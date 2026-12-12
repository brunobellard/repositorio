import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderKeyboardView } from '@/components/keyboard-view';
import { DueDatePicker, PaymentDatePicker, paymentDateToISO } from '@/components/payment-date';
import { Sheet } from '@/components/sheet';
import { Button, Card, Chip, Field, SectionLabel } from '@/components/ui';
import { useStore } from '@/data/store';
import { clientOpenItems, dateToDue, dueGroup, dueToDate, packageReceivable } from '@/lib/balance';
import { closeModal, confirmAction, notify } from '@/lib/confirm';
import { addDays, formatDateShort, isSameDay, startOfDay } from '@/lib/dates';
import { formatBRL, maskBRL, onlyDigits } from '@/lib/format';
import { activeFees, feeFor, packageServicesLabel, scheduledSessions } from '@/lib/packages';
import { colors, paymentLabels } from '@/theme/colors';
import type { ClientPackage, PaymentMethod } from '@/types';

const METHODS: PaymentMethod[] = ['pix', 'credito', 'debito', 'dinheiro'];

const VALIDITY = [
  { days: 30, label: '30 dias' },
  { days: 60, label: '60 dias' },
  { days: 90, label: '90 dias' },
  { days: 180, label: '6 meses' },
];

const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Corrige um pacote vendido (nome, sessões, validade e pagamento) ou exclui um vendido por engano. */
export default function EditarPacote() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { packages, loading, firstSync } = useStore();
  const pkg = packages.find((p) => p.id === id);
  if (!pkg) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        {loading || firstSync ? (
          // Na web (link direto ou F5) os dados chegam depois de abrir a tela; com a cópia do
          // aparelho já na tela, espera também a busca no servidor (pacote vendido em outro lugar)
          <>
            <ActivityIndicator color={colors.primary} />
            <Text className="mt-3 text-muted">Carregando pacote…</Text>
          </>
        ) : (
          <>
            <Text className="text-muted">Pacote não encontrado.</Text>
            <View className="mt-4">
              <Button title="Voltar" variant="secondary" onPress={closeModal} />
            </View>
          </>
        )}
      </View>
    );
  }
  // O formulário só nasce com o pacote carregado, para os campos virem preenchidos
  return <PackageForm key={pkg.id} pkg={pkg} />;
}

function PackageForm({ pkg: p }: { pkg: ClientPackage }) {
  const insets = useSafeAreaInsets();
  const {
    appointments,
    clients,
    services,
    profile,
    balanceEntries,
    updatePackage,
    updatePackagePayment,
    deletePackage,
    setBalanceDueDate,
  } = useStore();

  const [name, setName] = useState(p.name);
  const [sessions, setSessions] = useState(String(p.totalSessions));
  const [expiresAt, setExpiresAt] = useState<string | undefined>(p.expiresAt);
  // Pagamento: valor, forma e dia (a receita no Financeiro acompanha)
  const [paid, setPaid] = useState(p.totalPaid);
  const [method, setMethod] = useState<PaymentMethod>(p.paymentMethod);
  const [paidDay, setPaidDay] = useState(() => startOfDay(new Date(p.paidAt)));
  const [saving, setSaving] = useState(false);
  // Parcela com a data prevista sendo trocada
  const [editingDue, setEditingDue] = useState<string | null>(null);

  const client = clients.find((c) => c.id === p.clientId);
  const servicesLabel = packageServicesLabel(p, services);
  const scheduled = scheduledSessions(p, appointments);
  // Não dá para ter menos sessões do que as já usadas e agendadas
  const minSessions = Math.max(1, p.usedSessions + scheduled);
  const total = Number(sessions) || 0;
  const sessionsOk = total >= minSessions && total <= 99;
  // Atendimentos (não cancelados) ligados ao pacote: com eles o pacote não pode sair
  const linked = appointments.filter((a) => a.clientPackageId === p.id && a.status !== 'cancelado');
  const sold = startOfDay(new Date(p.createdAt));
  const paymentChanged = paid !== p.totalPaid || method !== p.paymentMethod || !isSameDay(paidDay, new Date(p.paidAt));
  const fee = feeFor(paid, method, activeFees(profile));
  // Parcelas a receber (pacote vendido a receber ou com uma parte paga)
  const rec = packageReceivable(balanceEntries, p);
  const parcels = balanceEntries
    .filter((e) => e.clientPackageId === p.id && e.kind === 'pacote')
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.id.localeCompare(b.id));
  const openById = new Map(clientOpenItems(balanceEntries, p.clientId).map((i) => [i.entry?.id, i.open]));
  const today = startOfDay(new Date());
  const editingParcel = parcels.find((e) => e.id === editingDue);
  // Com parcelas, o preço fica fixo: o que muda no pago na venda sai das parcelas em aberto
  // (da última para a primeira) ou entra na última
  const price = p.totalPaid + rec.total;
  const paidDiff = Math.round((paid - p.totalPaid) * 100) / 100;
  const paidTooMuch = rec.total > 0 && paidDiff > rec.open + 0.004;
  // Nada pago na venda: sem forma nem data de pagamento
  const showPayment = !(rec.total > 0 && paid === 0);
  const canSave = !!name.trim() && sessionsOk && !paidTooMuch && !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    let ok = await updatePackage(p.id, {
      name: name.trim(),
      totalSessions: total,
      expiresAt,
    });
    if (ok && paymentChanged) {
      ok = await updatePackagePayment(p.id, {
        totalPaid: paid,
        paymentMethod: method,
        paidAt: paymentDateToISO(paidDay),
      });
    }
    if (!ok) {
      setSaving(false);
      return;
    }
    notify('Pacote atualizado');
    closeModal();
  }

  function askDelete() {
    if (linked.length) {
      notify(
        'Pacote em uso',
        `Há ${linked.length === 1 ? '1 sessão marcada ou feita' : `${linked.length} sessões marcadas ou feitas`} com este pacote, então ele não pode ser excluído. Você pode corrigir o nome, as sessões e a validade.`,
        'info',
      );
      return;
    }
    confirmAction(
      'Excluir pacote?',
      `O pacote e a receita da venda (${formatBRL(p.totalPaid)}) saem do Financeiro${
        rec.total
          ? `, e as parcelas a receber saem do saldo da cliente${rec.paid ? ` (os ${formatBRL(rec.paid)} já pagos ficam como crédito dela)` : ''}`
          : ''
      }. Use quando o pacote foi vendido por engano ou devolvido. Não dá para desfazer.`,
      async () => {
        setSaving(true);
        const ok = await deletePackage(p.id);
        if (!ok) {
          setSaving(false);
          return;
        }
        notify('Pacote excluído');
        // Aberto por link não há tela anterior: vai para o início
        closeModal();
      },
      'Excluir',
    );
  }

  return (
    <HeaderKeyboardView>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text className="text-[15px] font-semibold text-ink">{client?.name ?? 'Cliente'}</Text>
          <Text className="mt-1 text-[13px] text-muted">
            {servicesLabel} · vendido em {formatDateShort(sold)}
          </Text>
          <Text className="mt-1 text-[13px] text-muted">
            {p.usedSessions} {p.usedSessions === 1 ? 'sessão usada' : 'sessões usadas'}
            {scheduled ? ` · ${scheduled} agendada${scheduled > 1 ? 's' : ''}` : ''}
          </Text>
        </Card>

        <View className="mt-4">
          <Field label="Nome do pacote" value={name} onChangeText={setName} placeholder="Ex: Combo 4 manutenções" />
        </View>

        <SectionLabel>Quantidade de sessões</SectionLabel>
        <TextInput
          value={sessions}
          onChangeText={(t) => setSessions(onlyDigits(t).slice(0, 2))}
          keyboardType="number-pad"
          placeholderTextColor={colors.muted}
          className={`w-28 rounded-2xl border bg-surface px-4 py-3 text-center text-[17px] text-ink ${
            sessionsOk ? 'border-line' : 'border-danger'
          }`}
        />
        <Text className="mt-1.5 text-[13px] text-muted">
          {sessionsOk
            ? 'Mudar as sessões não muda o valor pago.'
            : `Mínimo de ${minSessions} (sessões já usadas e agendadas).`}
        </Text>

        {rec.total > 0 ? (
          <>
            <SectionLabel>A receber</SectionLabel>
            <Card>
              <View className="flex-row justify-between">
                <Text className="text-[14px] text-ink">Preço do pacote</Text>
                <Text className="text-[14px] font-semibold text-ink">{formatBRL(price)}</Text>
              </View>
              <View className="mt-1 flex-row justify-between">
                <Text className="text-[13px] text-muted">Pago</Text>
                <Text className="text-[13px] text-muted">{formatBRL(p.totalPaid + rec.paid)}</Text>
              </View>
              <View className="mt-1 flex-row justify-between">
                <Text className="text-[13px] text-muted">Falta</Text>
                <Text className="text-[13px] font-semibold text-[#8A6420]">{formatBRL(rec.open)}</Text>
              </View>
              <View className="mt-2 border-t border-line">
                {parcels.map((e, i) => {
                  const open = openById.get(e.id) ?? 0;
                  const late = open > 0 && dueGroup(e.dueDate, today) === 'atrasado';
                  return (
                    <Pressable
                      key={e.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Mudar data da ${i + 1}ª parcela`}
                      disabled={open <= 0}
                      onPress={() => setEditingDue(e.id)}
                      className="flex-row items-center border-b border-line py-2.5 active:opacity-60">
                      <View className="flex-1">
                        <Text className={`text-[14px] ${late ? 'font-semibold text-[#B2474F]' : 'text-ink'}`}>
                          {parcels.length > 1 ? `${i + 1}ª parcela · ` : ''}
                          {e.dueDate
                            ? `${late ? 'atrasada desde' : open <= 0 ? 'prevista para' : 'receber em'} ${formatDateShort(dueToDate(e.dueDate))}`
                            : 'sem data'}
                        </Text>
                        <Text className="text-xs text-muted">
                          {open <= 0 ? 'Paga' : open < -e.amount ? `Falta ${formatBRL(open)}` : 'Em aberto'}
                        </Text>
                      </View>
                      <Text className="text-[14px] font-semibold text-ink">{formatBRL(-e.amount)}</Text>
                      {open > 0 ? (
                        <Ionicons name="calendar-outline" size={15} color={colors.muted} style={{ marginLeft: 8 }} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
              <Text className="mt-2 text-xs leading-5 text-muted">
                Toque numa parcela para mudar a data. Quando ela pagar, registre na ficha da cliente.
              </Text>
            </Card>
          </>
        ) : null}

        <SectionLabel>{rec.total > 0 ? 'Pago na venda' : 'Valor pago'}</SectionLabel>
        <TextInput
          accessibilityLabel="Valor pago"
          value={formatBRL(paid)}
          selectTextOnFocus
          onChangeText={(t) => setPaid(maskBRL(t).value)}
          keyboardType="number-pad"
          className={`rounded-2xl border bg-surface px-4 py-3 text-[17px] font-semibold text-ink ${
            paidTooMuch ? 'border-[#B2474F]' : 'border-line'
          }`}
        />
        {rec.total > 0 && paidDiff !== 0 ? (
          <Text className={`mt-1.5 text-[13px] leading-5 ${paidTooMuch ? 'text-[#B2474F]' : 'text-muted'}`}>
            {paidTooMuch
              ? `Falta receber só ${formatBRL(rec.open)} deste pacote, então o pago na venda pode ser no máximo ${formatBRL(p.totalPaid + rec.open)}.`
              : paidDiff > 0
                ? `O preço continua ${formatBRL(price)}: os ${formatBRL(paidDiff)} a mais saem das últimas parcelas.`
                : `O preço continua ${formatBRL(price)}: os ${formatBRL(-paidDiff)} a menos entram na última parcela.`}
          </Text>
        ) : null}

        {showPayment ? (
          <>
            <SectionLabel>Forma de pagamento</SectionLabel>
            <View className="flex-row flex-wrap">
              {METHODS.map((m) => (
                <Chip key={m} label={paymentLabels[m]} selected={method === m} onPress={() => setMethod(m)} />
              ))}
            </View>
            {fee > 0 ? (
              <Text className="text-[13px] text-muted">
                Taxa da maquininha: {formatBRL(fee)} · você recebe {formatBRL(paid - fee)}
              </Text>
            ) : null}

            <SectionLabel>Data do pagamento</SectionLabel>
            <PaymentDatePicker value={paidDay} onChange={setPaidDay} />
            <Text className="text-[13px] text-muted">
              {paymentChanged
                ? 'Ao salvar, a receita do pacote no Financeiro é corrigida.'
                : 'A receita entra no Financeiro neste dia.'}
            </Text>
          </>
        ) : null}

        <SectionLabel>Validade</SectionLabel>
        <View className="flex-row flex-wrap">
          <Chip label="Sem validade" selected={!expiresAt} onPress={() => setExpiresAt(undefined)} />
          {VALIDITY.map((v) => {
            const date = toISODate(addDays(sold, v.days));
            return (
              <Chip key={v.days} label={v.label} selected={expiresAt === date} onPress={() => setExpiresAt(date)} />
            );
          })}
          {expiresAt && !VALIDITY.some((v) => toISODate(addDays(sold, v.days)) === expiresAt) ? (
            <Chip label={`Atual: ${expiresAt.split('-').reverse().join('/')}`} selected onPress={() => {}} />
          ) : null}
        </View>
        <Text className="text-[13px] text-muted">
          {expiresAt
            ? `Vence em ${expiresAt.split('-').reverse().join('/')} (contado da venda)`
            : 'O pacote não vence.'}
        </Text>

        <View className="mt-6">
          <Button title="Excluir pacote" icon="trash-outline" variant="danger" onPress={askDelete} disabled={saving} />
        </View>
      </ScrollView>

      <Sheet
        visible={!!editingParcel}
        onClose={() => setEditingDue(null)}
        title="Data prevista para receber"
        subtitle={editingParcel ? `${formatBRL(openById.get(editingParcel.id) ?? 0)} · ${p.name}` : undefined}>
        {editingParcel ? (
          <DueDatePicker
            value={editingParcel.dueDate ? dueToDate(editingParcel.dueDate) : null}
            onChange={async (d) => {
              if (!d) return;
              if (await setBalanceDueDate(editingParcel.id, dateToDue(d))) setEditingDue(null);
            }}
          />
        ) : null}
      </Sheet>

      <View
        className="border-t border-line bg-surface px-5 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <Button
          title={saving ? 'Salvando…' : 'Salvar alterações'}
          loading={saving}
          onPress={save}
          disabled={!canSave}
        />
      </View>
    </HeaderKeyboardView>
  );
}
