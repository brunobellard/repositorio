// Financeiro › Equipe (plano Empresarial): o que cada pessoa atendeu no período e a comissão a pagar.
import { Pressable, Text, View } from 'react-native';

import { Card, SectionLabel } from '@/components/ui';
import { useStore } from '@/data/store';
import { confirmAction, notify } from '@/lib/confirm';
import { formatBRL } from '@/lib/format';
import { commissionReport, professionalLabel } from '@/lib/team';
import { colors } from '@/theme/colors';

export function TeamCommissions({
  from,
  to,
  periodLabel,
  isCurrentMonth,
}: {
  from: Date;
  to: Date;
  /** "no mês", "na semana"… */
  periodLabel: string;
  isCurrentMonth: boolean;
}) {
  const { appointments, transactions, professionals, profile, addTransaction } = useStore();
  if (!professionals.length) return null;

  const rows = commissionReport(
    appointments,
    transactions,
    professionals,
    professionalLabel(undefined, professionals, profile.ownerName),
    colors.primary,
    from,
    to,
  );
  // Só a titular e ninguém da equipe com movimento: nada a mostrar
  if (rows.length < 2) return null;

  function pay(r: (typeof rows)[number]) {
    confirmAction(
      `Pagar comissão de ${r.name}?`,
      `${formatBRL(r.due)} entra como despesa "Comissão · ${r.name}" no Financeiro.`,
      async () => {
        // Mês passado: a despesa fica no último dia daquele mês, para fechar a conta do mês
        const when = isCurrentMonth ? new Date() : new Date(to.getTime() - 60_000);
        const ok = await addTransaction({
          type: 'despesa',
          amount: r.due,
          category: 'Comissão',
          description: `Comissão · ${r.name}`,
          professionalId: r.professionalId,
          occurredAt: when.toISOString(),
        });
        if (ok) notify('Comissão registrada', `${formatBRL(r.due)} para ${r.name}.`);
      },
      'Registrar pagamento',
    );
  }

  return (
    <>
      <SectionLabel>Equipe {periodLabel}</SectionLabel>
      <Card className="mt-3 py-1">
        {rows.map((r, i) => (
          <View key={r.professionalId ?? 'titular'} className={`py-3 ${i ? 'border-t border-line' : ''}`}>
            <View className="flex-row items-center">
              <View className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
              <Text numberOfLines={1} className="flex-1 text-[14px] font-semibold text-ink">
                {r.name}
              </Text>
              <Text className="text-[14px] font-semibold text-ink">{formatBRL(r.revenue)}</Text>
            </View>
            <Text className="ml-[18px] text-xs text-muted">
              {r.served} {r.served === 1 ? 'atendimento concluído' : 'atendimentos concluídos'}
              {r.professionalId
                ? r.percent
                  ? ` · comissão ${String(r.percent).replace('.', ',')}% = ${formatBRL(r.commission)}`
                  : ' · sem comissão cadastrada'
                : ''}
            </Text>
            {r.professionalId && (r.commission > 0 || r.paid > 0) ? (
              <View className="ml-[18px] mt-1 flex-row items-center">
                <Text className="flex-1 text-xs text-muted">
                  {r.paid ? `Pago ${formatBRL(r.paid)} · ` : ''}
                  {r.due ? (
                    <Text className="font-semibold text-[#B2474F]">A pagar {formatBRL(r.due)}</Text>
                  ) : (
                    <Text className="font-semibold text-[#4A7356]">Tudo pago</Text>
                  )}
                </Text>
                {r.due ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Pagar comissão de ${r.name}`}
                    onPress={() => pay(r)}
                    hitSlop={6}
                    className="rounded-full border border-line bg-surface px-3 py-1 active:opacity-60">
                    <Text className="text-[12px] font-semibold text-primary-dark">Pagar</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        ))}
      </Card>
      <Text className="mt-2 text-[11px] leading-4 text-muted">
        Valor dos serviços dos atendimentos concluídos, pela data do atendimento, sem a taxa de deslocamento.
      </Text>
    </>
  );
}
