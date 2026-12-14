// Store falsa com uma conta grande (400 clientes, 3.000 atendimentos), para os testes de telas (CT-RES).
import { jest } from '@jest/globals';

import { appt, client, weekHours } from '../fixtures';

const N_CLIENTS = 400;
const N_APPTS = 3000;
const DAY = 86_400_000;

const clients = Array.from({ length: N_CLIENTS }, (_, i) =>
  client({ id: `c${i}`, name: `Cliente ${String(i).padStart(3, '0')}`, whatsapp: `1198765${String(i).padStart(4, '0')}` }),
);

const now = Date.now();
const appointments = Array.from({ length: N_APPTS }, (_, i) => {
  const start = new Date(now - (i % 400) * DAY + (i % 8) * 3_600_000);
  return appt({
    id: `a${i}`,
    clientId: `c${i % N_CLIENTS}`,
    status: i % 3 === 0 ? 'concluido' : 'pendente',
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + 3_600_000).toISOString(),
  });
});

export const bigStore = {
  loading: false,
  firstSync: false,
  loadFailed: false,
  profile: {
    id: 'u-1',
    businessName: 'QA Estúdio',
    ownerName: 'QA',
    slug: 'qa-estudio',
    recallDays: 20,
    planTier: 'pro',
    subscriptionStatus: 'active',
    billingCycle: 'monthly',
    onboardingCompleted: true,
    travelBufferMinutes: 0,
    paymentFees: {},
  },
  clients,
  appointments,
  blocks: [],
  professionals: [],
  services: [],
  packages: [],
  templates: [],
  transactions: [],
  balanceEntries: [],
  businessHours: weekHours,
  clientHistory: {},
  refresh: jest.fn(async () => true),
  removeBlock: jest.fn(),
  setAppointmentStatus: jest.fn(),
  loadExampleData: jest.fn(),
};
