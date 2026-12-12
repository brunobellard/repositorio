// Escolha da data em que um pagamento foi feito: hoje, ontem ou outra data (nunca no futuro).
import { useState } from 'react';
import { View } from 'react-native';

import { RangeCalendar } from '@/components/range-calendar';
import { Sheet } from '@/components/sheet';
import { Chip } from '@/components/ui';
import { addDays, formatDateShort, isSameDay, startOfDay } from '@/lib/dates';

/** Meio-dia do dia escolhido: a data não muda com o fuso ao virar ISO. Hoje = agora. */
export function paymentDateToISO(day: Date): string {
  const today = startOfDay(new Date());
  if (isSameDay(day, today)) return new Date().toISOString();
  const d = startOfDay(day);
  d.setHours(12);
  return d.toISOString();
}

export function PaymentDatePicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [open, setOpen] = useState(false);
  const today = startOfDay(new Date());
  const yesterday = addDays(today, -1);
  const isToday = isSameDay(value, today);
  const isYesterday = isSameDay(value, yesterday);

  return (
    <View className="flex-row flex-wrap">
      <Chip label="Hoje" selected={isToday} onPress={() => onChange(today)} />
      <Chip label="Ontem" selected={isYesterday} onPress={() => onChange(yesterday)} />
      <Chip
        label={!isToday && !isYesterday ? formatDateShort(value) : 'Outra data'}
        selected={!isToday && !isYesterday}
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} onClose={() => setOpen(false)} title="Data do pagamento">
        <RangeCalendar
          start={startOfDay(value)}
          end={null}
          allowPast
          allowFuture={false}
          onChange={(s, e) => {
            const picked = e ?? s;
            if (picked) {
              onChange(startOfDay(picked));
              setOpen(false);
            }
          }}
        />
      </Sheet>
    </View>
  );
}

/**
 * Data prevista para receber: em 7 dias, em 30 dias ou outra data (nunca no passado).
 * `allowNone` mostra "Sem data" (para "fica devendo"; parcelas de pacote sempre têm data).
 */
export function DueDatePicker({
  value,
  onChange,
  allowNone = false,
  title = 'Receber em',
}: {
  value: Date | null;
  onChange: (d: Date | null) => void;
  allowNone?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = startOfDay(new Date());
  const in7 = addDays(today, 7);
  const in30 = addDays(today, 30);
  const is7 = !!value && isSameDay(value, in7);
  const is30 = !!value && isSameDay(value, in30);
  const other = !!value && !is7 && !is30;

  return (
    <View className="flex-row flex-wrap">
      {allowNone ? <Chip label="Sem data" selected={!value} onPress={() => onChange(null)} /> : null}
      <Chip label="Em 7 dias" selected={is7} onPress={() => onChange(in7)} />
      <Chip label="Em 30 dias" selected={is30} onPress={() => onChange(in30)} />
      <Chip label={other ? formatDateShort(value!) : 'Outra data'} selected={other} onPress={() => setOpen(true)} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <RangeCalendar
          start={value ? startOfDay(value) : in30}
          end={null}
          onChange={(s, e) => {
            const picked = e ?? s;
            if (picked) {
              onChange(startOfDay(picked));
              setOpen(false);
            }
          }}
        />
      </Sheet>
    </View>
  );
}
