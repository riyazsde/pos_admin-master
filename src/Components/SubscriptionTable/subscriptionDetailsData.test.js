import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateEarlyTerminationFee,
  findClientIdByBusinessName,
  findClientIdByOwnerUserId,
  findSubscriptionById,
  getSubscriptionClientId,
  getSubscriptionDetailsData,
} from './subscriptionDetailsData.js';

describe('subscription detail context', () => {
  it('uses the client API subscription shape for billing details', () => {
    const details = getSubscriptionDetailsData({
      Clients_id: 123,
      Business_Name: 'Ayesha Restaurant',
      AccountSubscriptionDetails: { SubscriptionStatus: 'Active' },
      SubscriptionDetails: {
        CurrentPlan: {
          Admin_Plan_id: 7,
          PlanName: 'Pro + HW',
          Subscription_Type: 'SaaS + Hardware',
          Price: 69.99,
        },
        PurchaseDate: '2026-12-10T09:00:00.000Z',
        RenewalDate: '2028-12-09T09:00:00.000Z',
        NoOfRenewals: 0,
        AutoRenew: true,
        IsActive: true,
        IsDemo: false,
        PaymentStatus: 'Paid',
        PaymentMethod: 'Stripe',
        Currency: 'USD',
      },
    });

    assert.equal(details.businessName, 'Ayesha Restaurant');
    assert.equal(details.planName, 'Pro + HW');
    assert.equal(details.planType, 'SaaS + Hardware');
    assert.equal(details.contractMonthlyAmount, 69.99);
    assert.equal(details.purchaseDate, '2026-12-10T09:00:00.000Z');
    assert.equal(details.renewalDate, '2028-12-09T09:00:00.000Z');
    assert.equal(details.renewalCount, 0);
    assert.equal(details.contractStatus, 'Active');
    assert.equal(details.paymentStatus, 'Paid');
    assert.equal(details.paymentMethod, 'Stripe');
    assert.equal(details.currency, 'USD');
  });

  it('resolves a numeric client ID from subscription history records', () => {
    assert.equal(getSubscriptionClientId({ Client_id: 123 }), 123);
    assert.equal(
      getSubscriptionClientId({ Client_id: { Clients_id: '456' } }),
      456
    );
    assert.equal(getSubscriptionClientId({ Client_id: 'not-a-client-id' }), null);
  });

  it('resolves the client ID by an exact unique business-name match when absent', () => {
    const clients = [
      { Clients_id: 123, Business_Name: 'Ayesha Restaurant' },
      { Clients_id: 456, Business_Name: 'Other Restaurant' },
    ];

    assert.equal(
      findClientIdByBusinessName(clients, '  AYESHA RESTAURANT '),
      123
    );
    assert.equal(
      findClientIdByBusinessName(
        [{ Clients_id: 789, Display_Name: 'Ayesha Restaurant' }],
        'Ayesha Restaurant'
      ),
      789
    );
    assert.equal(
      findClientIdByBusinessName(
        [
          {
            Clients_id: 321,
            Business_Name: 'Legal Entity Name',
            Display_Name: 'Ayesha Restaurant',
          },
        ],
        ['Ayesha Restaurant']
      ),
      321
    );
    assert.equal(
      findClientIdByBusinessName(
        [...clients, { Clients_id: 789, Business_Name: 'Ayesha Restaurant' }],
        'Ayesha Restaurant'
      ),
      null
    );
  });

  it('resolves the client ID from the subscription owner user ID', () => {
    const clients = [
      { Clients_id: 14, Owner_User_id: 18 },
      { Clients_id: 15, Owner_User_id: 19 },
    ];

    assert.equal(findClientIdByOwnerUserId(clients, 18), 14);
    assert.equal(findClientIdByOwnerUserId(clients, '19'), 15);
    assert.equal(findClientIdByOwnerUserId(clients, 20), null);
    assert.equal(
      findClientIdByOwnerUserId(
        [...clients, { Clients_id: 16, Owner_User_id: 18 }],
        18
      ),
      null
    );
  });

  it('derives customer, plan, and payment context from the selected record', () => {
    const details = getSubscriptionDetailsData({
      Business_Name: 'HARI Bars',
      Mode_Of_Payment: 'Bank transfer',
      Transaction_Reference: 'TX-101',
      Plan: {
        PlanName: 'Audit Plan',
        Subscription_Type: 'SaaS',
        Price: 125,
      },
    });

    assert.equal(details.businessName, 'HARI Bars');
    assert.equal(details.planName, 'Audit Plan');
    assert.equal(details.planType, 'SaaS');
    assert.equal(details.contractMonthlyAmount, 125);
    assert.equal(details.paymentMethod, 'Bank transfer');
    assert.equal(details.transactionReference, 'TX-101');
    assert.deepEqual(details.billingHistory, []);
  });

  it('uses only billing rows attached to the selected subscription', () => {
    const billingHistory = [{ Transaction_Reference: 'TX-202' }];
    const details = getSubscriptionDetailsData({
      Business_Name: 'riyaz',
      Plan: { PlanName: 'Pro+HW' },
      Billing_History: billingHistory,
    });

    assert.equal(details.businessName, 'riyaz');
    assert.equal(details.planName, 'Pro+HW');
    assert.equal(details.billingHistory, billingHistory);
    assert.deepEqual(
      getSubscriptionDetailsData({ Plan: { PlanName: 'Other plan' } }).billingHistory,
      []
    );
  });

  it('resolves detail context from the selected subscription ID', () => {
    const subscriptions = [
      {
        Subscription_id: 25,
        Business_Name: 'HARI Bars',
        Mode_Of_Payment: 'Stripe',
        Transaction_Reference: 'HARI-TX',
        Amount: 1234,
        Plan: {
          PlanName: 'TRIAXX-AUDIT-20261022',
          Subscription_Type: 'SaaS Only',
          Price: 299,
        },
      },
      {
        Subscription_id: 65,
        Business_Name: 'riyaz',
        Mode_Of_Payment: 'Stripe',
        Transaction_Reference: 'RIYAZ-TX',
        Amount: 69.99,
        Plan: {
          PlanName: 'Pro + HW',
          Subscription_Type: 'SaaS + Hardware',
          Price: 299,
        },
      },
      {
        Subscription_id: 19,
        Business_Name: 'Restaurant Beef Cairo',
        Transaction_Reference: 'TEMPLATE-TX',
        Billing_History: [{ Transaction_Reference: 'TEMPLATE-TX' }],
        Plan: { PlanName: 'Starter', Price: 29 },
      },
    ];

    const hariDetails = getSubscriptionDetailsData(
      findSubscriptionById(subscriptions, 25)
    );
    const riyazDetails = getSubscriptionDetailsData(
      findSubscriptionById(subscriptions, '65')
    );

    assert.equal(hariDetails.businessName, 'HARI Bars');
    assert.equal(hariDetails.planName, 'TRIAXX-AUDIT-20261022');
    assert.equal(hariDetails.contractMonthlyAmount, 1234);
    assert.equal(hariDetails.transactionReference, 'HARI-TX');
    assert.deepEqual(hariDetails.billingHistory, []);
    assert.equal(riyazDetails.businessName, 'riyaz');
    assert.equal(riyazDetails.planName, 'Pro + HW');
    assert.equal(riyazDetails.contractMonthlyAmount, 69.99);
    assert.equal(riyazDetails.transactionReference, 'RIYAZ-TX');
    assert.deepEqual(riyazDetails.billingHistory, []);
  });

  it('uses the selected contract amount and matches the known ETF oracle', () => {
    const subscriptions = [
      {
        Subscription_id: 1,
        Amount: 299,
        Plan: { PlanName: 'Selected contract', Price: 349 },
      },
      {
        Subscription_id: 2,
        Amount: 29,
        Plan: { PlanName: 'Starter', Price: 29 },
      },
    ];
    const selected = findSubscriptionById(subscriptions, 1);
    const details = getSubscriptionDetailsData(selected);

    assert.equal(details.contractMonthlyAmount, 299);
    assert.equal(calculateEarlyTerminationFee(details.contractMonthlyAmount, 12, 50), 1794);
    assert.equal(calculateEarlyTerminationFee(null, 12, 50), null);
  });
});
