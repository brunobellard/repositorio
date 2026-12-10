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
