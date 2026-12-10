export const findSubscriptionById = (subscriptions, subscriptionId) => {
  if (
    !Array.isArray(subscriptions) ||
    subscriptionId === null ||
    subscriptionId === undefined
  ) {
    return null;
  }

  return (
    subscriptions.find(
      (subscription) =>
        String(subscription?.Subscription_id) === String(subscriptionId)
    ) || null
  );
};

const getNumericId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export const getSubscriptionClientId = (subscription) => {
  const candidates = [
    subscription?.Clients_id,
    subscription?.Client_id?.Clients_id,
    subscription?.Client_id,
    subscription?.Client_Id?.Clients_id,
    subscription?.Client_Id,
    subscription?.ClientId,
    subscription?.Client?.Clients_id,
  ];

  return candidates.map(getNumericId).find((id) => id !== null) ?? null;
};

export const findClientIdByOwnerUserId = (clients, restaurantUserId) => {
  const ownerUserId = getNumericId(restaurantUserId);
  if (ownerUserId === null || !Array.isArray(clients)) return null;

  const matchingIds = clients
    .filter((client) => getNumericId(client?.Owner_User_id) === ownerUserId)
    .map((client) => getNumericId(client?.Clients_id))
    .filter((id) => id !== null);

  return matchingIds.length === 1 ? matchingIds[0] : null;
};

export const findClientIdByBusinessName = (clients, businessName) => {
  const names = Array.isArray(businessName) ? businessName : [businessName];
  const normalizedNames = new Set(
    names
      .filter((name) => name !== null && name !== undefined)
      .map((name) => String(name).trim().toLocaleLowerCase())
      .filter(Boolean)
  );
  if (normalizedNames.size === 0 || !Array.isArray(clients)) return null;

  const matchingIds = clients
    .filter((client) => {
      const clientNames = [
        client?.Business_Name,
        client?.Display_Name,
        client?.About?.Business_Name,
        client?.About?.Display_Name,
      ];
      return clientNames.some(
        (name) =>
          name &&
          normalizedNames.has(String(name).trim().toLocaleLowerCase())
      );
    })
    .map((client) => getNumericId(client?.Clients_id))
    .filter((id) => id !== null);

  return matchingIds.length === 1 ? matchingIds[0] : null;
};

export const calculateEarlyTerminationFee = (
  monthlyAmount,
  contractMonths,
  percentage
) => {
  if (
    monthlyAmount === null ||
    monthlyAmount === undefined ||
    monthlyAmount === '' ||
    contractMonths === null ||
    contractMonths === undefined ||
    contractMonths === '' ||
    percentage === null ||
    percentage === undefined ||
    percentage === ''
  ) {
    return null;
  }

  const amount = Number(monthlyAmount);
  const months = Number(contractMonths);
  const rate = Number(percentage);

  if (
    !Number.isFinite(amount) ||
    !Number.isFinite(months) ||
    !Number.isFinite(rate) ||
    amount < 0 ||
    months < 0 ||
    rate < 0
  ) {
    return null;
  }

  return Math.round(amount * months * (rate / 100) * 100) / 100;
};

export const getSubscriptionDetailsData = (subscription) => {
  const subscriptionDetails = subscription?.SubscriptionDetails || {};
  const accountSubscriptionDetails =
    subscription?.AccountSubscriptionDetails || {};
  const plan =
    subscriptionDetails?.CurrentPlan ||
    subscription?.Plan ||
    {};
  const billingHistory = subscription?.Billing_History ?? subscription?.billingHistory;
  const contractMonthlyAmount =
    subscriptionDetails?.CurrentPlan?.Price ??
    subscription?.Amount ??
    subscription?.Monthly_Amount ??
    subscription?.Subscription_Amount ??
    plan.Price ??
    null;

  return {
    businessName:
      subscription?.Business_Name ??
      subscription?.Client?.Business_Name ??
      subscription?.Client_id?.Business_Name ??
      '—',
    planName: plan.PlanName ?? '—',
    planType: plan.Subscription_Type ?? '—',
    contractMonthlyAmount,
    purchaseDate:
      subscriptionDetails?.PurchaseDate ??
      subscription?.Purchase_Date ??
      null,
    renewalDate:
      subscriptionDetails?.RenewalDate ??
      subscription?.Renewal_Date ??
      null,
    nextBillingDate:
      subscription?.Next_Billing_Date ??
      subscription?.NextBillingDate ??
      null,
    contractEndDate:
      subscriptionDetails?.ContractEndDate ??
      subscription?.Contract_End_Date ??
      null,
    renewalCount:
      subscriptionDetails?.NoOfRenewals ??
      subscription?.Renewal_Count ??
      subscription?.No_Of_Renewals ??
      null,
    deviceCount: subscription?.Device_Count ?? null,
    depositAmount: subscription?.Deposit_Amount ?? null,
    depositStatus: subscription?.Deposit_Status ?? null,
    contractStatus:
      accountSubscriptionDetails?.SubscriptionStatus ??
      subscriptionDetails?.IsActive ??
      subscription?.Contract_Status ??
      subscription?.Subscription_Status ??
      null,
    paymentMethod:
      subscriptionDetails?.PaymentMethod ??
      subscription?.Mode_Of_Payment ??
      subscription?.Payment_Method ??
      subscription?.PaymentMethod ??
      '—',
    paymentStatus:
      subscriptionDetails?.PaymentStatus ??
      subscription?.Payment_Status ??
      subscription?.PaymentStatus ??
      null,
    currency: subscriptionDetails?.Currency ?? 'USD',
    transactionReference:
      subscription?.Transaction_Reference ??
      subscription?.TransactionReference ??
      '—',
    billingHistory: Array.isArray(billingHistory) ? billingHistory : [],
  };
};
