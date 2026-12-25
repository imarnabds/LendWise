import { test, expect, Page } from '@playwright/test';

const API_ORIGIN = '**/api';

const lenderA = {
  _id: 'lender-a-e2e-1',
  id: 'lender-a-e2e-1',
  name: 'Lender Alpha',
  role: 'LENDER',
  email: 'lender.a@ira-e2e.test',
  phone: '9000000001',
};

const lenderB = {
  _id: 'lender-b-e2e-2',
  id: 'lender-b-e2e-2',
  name: 'Lender Beta',
  role: 'LENDER',
  email: 'lender.b@ira-e2e.test',
  phone: '9000000002',
};

const loanA = {
  loanId: 'loan-e2e-1',
  id: 'loan-e2e-1',
  borrowerName: 'Asha Borrower',
  borrowerPhone: '9000000099',
  principal: 10000,
  principalAmount: 10000,
  interestRate: 2,
  durationMonths: 5,
  totalInterest: 1000,
  totalPayable: 11000,
  amountPaid: 0,
  remainingBalance: 11000,
  emi: 2200,
  dueDate: '05',
  status: 'Active',
  startDate: '2026-01-01',
  monthlyInterest: 200,
};

async function mockAuthAndCoreReads(page: Page, activeUser: { current: typeof lenderA }) {
  await page.route(`${API_ORIGIN}/auth/me`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: activeUser.current }) });
  });
  await page.route(`${API_ORIGIN}/auth/login`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: `fake-jwt-${activeUser.current.id}`, user: activeUser.current }),
    });
  });
  await page.route(`${API_ORIGIN}/loans/dashboard**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        totalBorrowers: 1, totalAmountLent: 10000, totalPaid: 0, remainingBalance: 11000,
        activeLoans: 1, monthlyInterest: 200, pendingPayments: 0, overdueAccounts: 0,
        loanPortfolio: [{ name: 'Active', value: 1 }], incomeData: [],
      }),
    });
  });
  await page.route(`${API_ORIGIN}/loans?**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: [loanA], pagination: { currentPage: 1, totalPages: 1, totalRecords: 1, limit: 100 } }),
    });
  });
}

test.describe('IRA Web E2E — Durable Payment Recovery, Account Isolation & Reconciliation', () => {
  test('uncertain 503 preserves key across reload, shows global banner, isolates accounts, and replays safely', async ({ page }) => {
    const activeUser = { current: lenderA };
    const seenKeys: string[] = [];
    let attempt = 0;

    await mockAuthAndCoreReads(page, activeUser);
    await page.route(`${API_ORIGIN}/payments`, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      attempt += 1;
      seenKeys.push(route.request().headers()['idempotency-key'] || '');
      if (attempt === 1) {
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true, message: 'election in progress' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ idempotentReplay: true, message: 'Duplicate safely ignored', payment: { _id: 'p-1', amount: 2200 } }),
      });
    });

    // Seed authenticated Lender A session
    await page.goto('/login');
    await page.evaluate((uid) => {
      localStorage.setItem('token', `fake-jwt-${uid}`);
    }, lenderA.id);

    await page.goto('/lender/record-payment');
    await page.locator('select').first().selectOption(loanA.id);
    await page.getByRole('button', { name: /record payment/i }).click();

    // Wait for uncertain/frozen state after automatic retries exhaust
    await expect(page.getByText(/Unresolved Payment/i)).toBeVisible({ timeout: 10_000 });
    expect(seenKeys.length).toBeGreaterThanOrEqual(1);
    const firstKey = seenKeys[0];
    expect(firstKey.length).toBeGreaterThan(0);
    expect(seenKeys.every((k) => k === firstKey)).toBe(true);

    // Navigate to dashboard -> global unresolved banner MUST be visible
    await page.goto('/lender/dashboard');
    await expect(page.getByTestId('global-unresolved-payments-banner')).toBeVisible();

    // Reload page -> banner persists from durable localStorage
    await page.reload();
    await expect(page.getByTestId('global-unresolved-payments-banner')).toBeVisible();

    // Switch to Lender B -> MUST NOT see Lender A's unresolved payment banner!
    activeUser.current = lenderB;
    await page.evaluate((uid) => localStorage.setItem('token', `fake-jwt-${uid}`), lenderB.id);
    await page.goto('/lender/dashboard');
    await expect(page.getByTestId('global-unresolved-payments-banner')).toHaveCount(0);

    // Switch back to Lender A -> exact unresolved intent recovered & retried safely!
    activeUser.current = lenderA;
    await page.evaluate((uid) => localStorage.setItem('token', `fake-jwt-${uid}`), lenderA.id);
    await page.goto('/lender/dashboard');
    await expect(page.getByTestId('global-unresolved-payments-banner')).toBeVisible();
    await page.getByRole('button', { name: /Resolve Now/i }).click();
    await expect(page.getByText(/Unresolved Payment/i)).toBeVisible();

    // Now simulate server returning 200 idempotent replay
    attempt = 2;
    await page.getByRole('button', { name: /Retry Same Payment Safely/i }).first().click();
    await expect(page.getByTestId('global-unresolved-payments-banner')).toHaveCount(0, { timeout: 10_000 });
    expect(seenKeys[seenKeys.length - 1]).toBe(firstKey);
  });

  test('409 IDEMPOTENCY_CONFLICT locks payment until server reconciliation check is acknowledged', async ({ page }) => {
    const activeUser = { current: lenderA };
    await mockAuthAndCoreReads(page, activeUser);
    await page.route(`${API_ORIGIN}/payments`, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      return route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ errorCode: 'IDEMPOTENCY_CONFLICT', retryable: false, message: 'Payload mismatch' }),
      });
    });
    await page.route(`${API_ORIGIN}/payments/by-idempotency-key/**`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          found: true,
          idempotencyKey: 'any',
          payment: { _id: 'pay-srv-9', amount: 2200, mode: 'UPI', reference: 'UPI/999' },
        }),
      });
    });

    await page.goto('/login');
    await page.evaluate((uid) => localStorage.setItem('token', `fake-jwt-${uid}`), lenderA.id);
    await page.goto('/lender/record-payment');
    await page.locator('select').first().selectOption(loanA.id);
    await page.getByRole('button', { name: /record payment/i }).click();

    await expect(page.getByText(/Reconciliation Required — Reference Conflict Detected/i)).toBeVisible();
    await page.getByRole('button', { name: /Check Server Status/i }).click();
    await expect(page.getByText(/Confirmed on server/i)).toBeVisible();
    await page.getByRole('button', { name: /Acknowledge & Clear/i }).click();
    await expect(page.getByText(/Reconciliation Required/i)).toHaveCount(0);
  });
});
