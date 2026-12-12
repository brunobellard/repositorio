// Ficha da cliente: saldo (crédito a favor ou o que ela deve), extrato dos movimentos
// e "Registrar pagamento" para o dinheiro que chega fora de um atendimento.
// O que ela deve aparece por item (parcelas de pacote e "fica devendo"), com a data prevista.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { DueDatePicker, PaymentDatePicker, paymentDateToISO } from '@/components/payment-date';
import { Sheet } from '@/components/sheet';
import { Button, Card, Chip } from '@/components/ui';
import { useStore } from '@/data/store';
import { balanceKindLabels, clientBalance, clientOpenItems, dateToDue, dueGroup, dueToDate, type OpenItem } from '@/lib/balance';
import { confirmAction, notify } from '@/lib/confirm';
import { formatDateShort, startOfDay } from '@/lib/dates';
import { formatBRL, maskBRL } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';
import type { PaymentMethod } from '@/types';

const METHODS: PaymentMethod[] = ['pix', 'credito', 'debito', 'dinheiro'];
const PREVIEW = 4;

export function ClientBalance({ clientId }: { clientId: string }) {
  const { balanceEntries, appointments, packages, registerClientPayment, deleteClientPayment, setBalanceDueDate } = useStore();
  // Mais recentes primeiro; parcelas lançadas juntas, pela data prevista
  const entries = balanceEntries
    .filter((e) => e.clientId === clientId)
    .sort(
      (a, b) =>
        b.occurredAt.localeCompare(a.occurredAt) || (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.id.localeCompare(b.id),
    );
  const balance = clientBalance(balanceEntries, clientId);
  const [showAll, setShowAll] = useState(false);
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [saving, setSaving] = useState(false);
  // Item a receber com a data prevista sendo trocada
  const [editing, setEditing] = useState<OpenItem | null>(null);
  const today = startOfDay(new Date());
  const openItems = clientOpenItems(balanceEntries, clientId);
  const next = openItems.find((i) => i.dueDate);
  const overdue = openItems.filter((i) => dueGroup(i.dueDate, today) === 'atrasado');

  /** De onde veio o valor a receber */
  function sourceOf(i: OpenItem): string {
    const e = i.entry;
    if (!e) return 'Crédito desfeito depois de usado';
    if (e.clientPackageId) {
      const pkg = packages.find((p) => p.id === e.clientPackageId);
      const parcels = balanceEntries
        .filter((x) => x.clientPackageId === e.clientPackageId && x.kind === 'pacote')
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.id.localeCompare(b.id));
      const pos = parcels.findIndex((x) => x.id === e.id) + 1;
      return `${pkg?.name ?? 'Pacote'}${parcels.length > 1 ? ` · ${pos}ª de ${parcels.length}` : ''}`;
    }
    const appt = e.appointmentId ? appointments.find((a) => a.id === e.appointmentId) : undefined;
    return appt ? `Atendimento de ${formatDateShort(appt.startsAt)}` : balanceKindLabels[e.kind];
  }

  async function changeDue(d: Date | null) {
    if (!editing?.entry) return;
    const ok = await setBalanceDueDate(editing.entry.id, d ? dateToDue(d) : null);
    if (ok) setEditing(null);
  }

  function openPayment() {
    // Já sugere o valor que ela deve
    setAmount(balance < 0 ? -balance : 0);
    setMethod(null);
    setDay(startOfDay(new Date()));
    setPaying(true);
  }

  function save() {
    if (!amount || !method || saving) return;
    const extra = Math.round((balance + amount) * 100) / 100;
    if (extra > 0) {
      // Valor acima do que ela deve: confirma antes (ex.: dígitos a mais no campo)
      confirmAction(
        balance < 0 ? 'Pagamento maior que a dívida' : 'Pagamento como crédito',
        balance < 0
          ? `${formatBRL(amount)} é mais do que ela deve (${formatBRL(-balance)}). Os ${formatBRL(extra)} a mais ficam como crédito dela. Registrar mesmo assim?`
          : `Ela não deve nada, então os ${formatBRL(amount)} ficam como crédito dela${balance > 0 ? ` (com o que já tem, ${formatBRL(extra)})` : ''}. Registrar mesmo assim?`,
        register,
        'Registrar',
      );
      return;
    }
    register();
  }

  async function register() {
    if (!method) return;
    setSaving(true);
    const ok = await registerClientPayment(clientId, { amount, paymentMethod: method, paidAt: paymentDateToISO(day) });
    setSaving(false);
    if (!ok) return;
    setPaying(false);
    const after = Math.round((balance + amount) * 100) / 100;
    notify(
      'Pagamento registrado',
      `${formatBRL(amount)} entrou no Financeiro.${after < 0 ? ` Ainda faltam ${formatBRL(-after)}.` : after > 0 ? ` Ficou ${formatBRL(after)} de crédito.` : ' O saldo está zerado.'}`,
    );
  }

  function removePayment(entryId: string, value: number) {
    confirmAction(
      'Apagar pagamento?',
      `O pagamento de ${formatBRL(value)} sai do saldo da cliente e do Financeiro. Não dá para desfazer.`,
      () => deleteClientPayment(entryId),
      'Apagar',
    );
  }

  const visible = showAll ? entries : entries.slice(0, PREVIEW);
  const after = Math.round((balance + amount) * 100) / 100;

  return (
    <>
      <View className="mb-2 mt-5 flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wider text-muted">Saldo</Text>
        {!paying ? (
          <Pressable accessibilityRole="button" onPress={openPayment} className="py-1 active:opacity-60">
            <Text className="text-[13px] font-semibold text-primary-dark">+ Registrar pagamento</Text>
          </Pressable>
        ) : null}
      </View>
      <Card>
        <View className="flex-row items-center">
          <Ionicons
            name={balance < 0 ? 'alert-circle-outline' : balance > 0 ? 'wallet-outline' : 'checkmark-circle-outline'}
            size={20}
            color={balance < 0 ? '#8A6420' : balance > 0 ? '#1C7A4B' : colors.muted}
          />
          <Text
            className={`ml-2 flex-1 text-[16px] font-semibold ${balance < 0 ? 'text-[#8A6420]' : balance > 0 ? 'text-[#1C7A4B]' : 'text-ink'}`}>
            {balance < 0 ? `Deve ${formatBRL(-balance)}` : balance > 0 ? `${formatBRL(balance)} de crédito` : 'Nada pendente'}
          </Text>
        </View>
        {overdue.length ? (
          <Text className="mt-1 text-[13px] font-semibold text-[#B2474F]">
            {formatBRL(overdue.reduce((t, i) => t + i.open, 0))} atrasado desde {formatDateShort(dueToDate(overdue[0].dueDate!))}
          </Text>
        ) : next ? (
          <Text className="mt-1 text-[13px] text-muted">
            Próximo: {formatBRL(next.open)} em {formatDateShort(dueToDate(next.dueDate!))}
          </Text>
        ) : null}

        {/* A receber, item por item (o pagamento quita primeiro o mais antigo) */}
        {openItems.length && !paying ? (
          <View className="mt-3 rounded-2xl bg-bg px-3 py-1">
            {openItems.map((i, idx) => {
              const late = dueGroup(i.dueDate, today) === 'atrasado';
              return (
                <Pressable
                  key={i.entry?.id ?? 'ajuste'}
                  accessibilityRole={i.entry ? 'button' : undefined}
                  accessibilityLabel={i.entry ? `Mudar data prevista de ${formatBRL(i.open)}` : undefined}
                  disabled={!i.entry}
                  onPress={() => setEditing(i)}
                  className={`flex-row items-center py-2.5 active:opacity-60 ${idx ? 'border-t border-line' : ''}`}>
                  <View className="flex-1">
                    <Text className={`text-[14px] ${late ? 'font-semibold text-[#B2474F]' : 'text-ink'}`}>
                      {i.dueDate
                        ? `${late ? 'Atrasado desde' : 'Receber em'} ${formatDateShort(dueToDate(i.dueDate))}`
                        : 'Sem data prevista'}
                    </Text>
                    <Text className="text-xs text-muted" numberOfLines={1}>
                      {sourceOf(i)}
                      {i.open < i.amount ? ` · pago ${formatBRL(i.amount - i.open)} de ${formatBRL(i.amount)}` : ''}
                    </Text>
                  </View>
                  <Text className={`text-[14px] font-semibold ${late ? 'text-[#B2474F]' : 'text-[#8A6420]'}`}>{formatBRL(i.open)}</Text>
                  {i.entry ? <Ionicons name="calendar-outline" size={15} color={colors.muted} style={{ marginLeft: 8 }} /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {!entries.length && !paying ? (
          <Text className="mt-1 text-[13px] leading-5 text-muted">
            Quando ela pagar a mais e você guardar como crédito, ou ficar devendo parte de um atendimento, aparece
            aqui.
          </Text>
        ) : null}

        {/* Registrar pagamento */}
        {paying ? (
          <View className="mt-3 border-t border-line pt-3">
            <Text className="text-[14px] font-semibold text-ink">Valor recebido</Text>
            <TextInput
              accessibilityLabel="Valor do pagamento"
              value={formatBRL(amount)}
              selectTextOnFocus
              onChangeText={(t) => setAmount(maskBRL(t).value)}
              keyboardType="number-pad"
              className="mt-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[17px] font-semibold text-ink"
            />
            {amount > 0 ? (
              <Text className="mt-1.5 text-xs text-muted">
                {after < 0
                  ? `Depois do pagamento, ainda faltam ${formatBRL(-after)}.`
                  : after > 0
                    ? `Depois do pagamento, ela fica com ${formatBRL(after)} de crédito.`
                    : 'Com este pagamento, o saldo fica zerado.'}
              </Text>
            ) : null}
            <Text className="mb-2 mt-3 text-[14px] font-semibold text-ink">Forma de pagamento</Text>
            <View className="flex-row flex-wrap">
              {METHODS.map((m) => (
                <Chip key={m} label={paymentLabels[m]} selected={method === m} onPress={() => setMethod(m)} />
              ))}
            </View>
            <Text className="mb-2 mt-1 text-[14px] font-semibold text-ink">Data do pagamento</Text>
            <PaymentDatePicker value={day} onChange={setDay} />
            <Text className="mb-3 text-xs text-muted">A receita entra no Financeiro neste dia.</Text>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button title="Cancelar" variant="secondary" onPress={() => setPaying(false)} />
              </View>
              <View className="flex-1">
                <Button title="Registrar" onPress={save} disabled={!amount || !method} loading={saving} />
              </View>
            </View>
          </View>
        ) : null}

        {/* Extrato */}
        {entries.length ? (
          <View className="mt-2">
            {visible.map((e) => {
              const appt = e.appointmentId ? appointments.find((a) => a.id === e.appointmentId) : undefined;
              const pkg = e.clientPackageId ? packages.find((p) => p.id === e.clientPackageId) : undefined;
              const detail = appt
                ? `Atendimento de ${formatDateShort(appt.startsAt)}`
                : pkg
                ? `${pkg.name}${e.dueDate ? ` · prevista para ${formatDateShort(dueToDate(e.dueDate))}` : ''}`
                : e.note || (e.kind === 'pagamento' ? 'Recebido fora de um atendimento' : '');
              return (
                <View key={e.id} className="flex-row items-center border-t border-line py-2.5">
                  <Pressable
                    accessibilityRole={appt ? 'button' : undefined}
                    disabled={!appt}
                    onPress={() => appt && router.push(`/agendamento/${appt.id}`)}
                    className="flex-1">
                    <Text className="text-[14px] text-ink">{balanceKindLabels[e.kind]}</Text>
                    <Text className="text-xs text-muted">
                      {formatDateShort(e.occurredAt)}
                      {detail ? ` · ${detail}` : ''}
                    </Text>
                  </Pressable>
                  <Text className={`text-[14px] font-semibold ${e.amount > 0 ? 'text-[#1C7A4B]' : 'text-[#8A6420]'}`}>
                    {e.amount > 0 ? '+' : '−'} {formatBRL(Math.abs(e.amount))}
                  </Text>
                  {e.kind === 'pagamento' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Apagar pagamento de ${formatBRL(e.amount)}`}
                      onPress={() => removePayment(e.id, e.amount)}
                      hitSlop={8}
                      className="ml-2 p-1">
                      <Ionicons name="trash-outline" size={16} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            {entries.length > PREVIEW ? (
              <Pressable accessibilityRole="button" onPress={() => setShowAll((v) => !v)} className="pt-2">
                <Text className="text-[13px] font-semibold text-primary-dark">
                  {showAll ? 'Mostrar menos' : `Ver todos (${entries.length})`}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Card>

      {/* Mudar a data prevista */}
      <Sheet
        visible={!!editing}
        onClose={() => setEditing(null)}
        title="Data prevista para receber"
        subtitle={editing ? `${formatBRL(editing.open)} · ${sourceOf(editing)}` : undefined}>
        {editing ? (
          <DueDatePicker
            value={editing.dueDate ? dueToDate(editing.dueDate) : null}
            onChange={changeDue}
            allowNone={editing.entry?.kind === 'divida'}
          />
        ) : null}
      </Sheet>
    </>
  );
}
