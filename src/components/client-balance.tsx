// Ficha da cliente: saldo (crédito a favor ou o que ela deve), extrato dos movimentos
// e "Registrar pagamento" para o dinheiro que chega fora de um atendimento.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { PaymentDatePicker, paymentDateToISO } from '@/components/payment-date';
import { Button, Card, Chip } from '@/components/ui';
import { useStore } from '@/data/store';
import { balanceKindLabels, clientBalance } from '@/lib/balance';
import { confirmAction, notify } from '@/lib/confirm';
import { formatDateShort, startOfDay } from '@/lib/dates';
import { formatBRL, maskBRL } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';
import type { PaymentMethod } from '@/types';

const METHODS: PaymentMethod[] = ['pix', 'credito', 'debito', 'dinheiro'];
const PREVIEW = 4;

export function ClientBalance({ clientId }: { clientId: string }) {
  const { balanceEntries, appointments, registerClientPayment, deleteClientPayment } = useStore();
  const entries = balanceEntries.filter((e) => e.clientId === clientId);
  const balance = clientBalance(balanceEntries, clientId);
  const [showAll, setShowAll] = useState(false);
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [saving, setSaving] = useState(false);

  function openPayment() {
    // Já sugere o valor que ela deve
    setAmount(balance < 0 ? -balance : 0);
    setMethod(null);
    setDay(startOfDay(new Date()));
    setPaying(true);
  }

  async function save() {
    if (!amount || !method || saving) return;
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
              const detail = appt
                ? `Atendimento de ${formatDateShort(appt.startsAt)}`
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
    </>
  );
}
