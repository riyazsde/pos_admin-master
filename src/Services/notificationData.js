const firstValue = (record, fields) =>
  fields
    .map((field) => record?.[field])
    .find((value) => value !== undefined && value !== null && value !== '');

const getInboxItems = (payload) => {
  const candidates = [
    payload?.data,
    payload?.notifications,
    payload?.inbox,
    payload?.items,
    payload,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    for (const field of ['notifications', 'inbox', 'items', 'records', 'data']) {
      if (Array.isArray(candidate?.[field])) return candidate[field];
    }
  }

  throw new Error('Admin inbox response did not contain a notification list.');
};

export const normalizeAdminInbox = (payload) => {
  if (payload?.success === false) {
    throw new Error(payload?.message || 'Failed to load admin inbox');
  }

  return getInboxItems(payload).map((notification, index) => {
    const item =
      notification && typeof notification === 'object' ? notification : {};
    const id = firstValue(item, [
      'id',
      '_id',
      'Notification_id',
      'Notification_Id',
      'Notification_map_employee_id',
      'notificationId',
      'notification_id',
    ]);
    const title = firstValue(item, [
      'title',
      'Title',
      'subject',
      'Subject',
      'notificationTitle',
      'Notification_Title',
      'notification_title',
      'notification_type',
      'Notification_Type',
    ]);
    const description = firstValue(item, [
      'description',
      'Description',
      'message',
      'Message',
      'body',
      'Body',
      'content',
      'Content',
      'notification_message',
      'Notification_Message',
    ]);
    const priority = firstValue(item, [
      'priority',
      'Priority',
      'severity',
      'Severity',
      'tag',
      'Tag',
    ]);
    const createdAt = firstValue(item, [
      'createdAt',
      'CreatedAt',
      'created_at',
      'Created_at',
      'timestamp',
      'Timestamp',
      'sentAt',
      'SentAt',
      'time',
      'Time',
      'notification_time',
      'Notification_Time',
      'date',
      'Date',
    ]);

    return {
      ...item,
      id: String(id ?? `notification-${index}`),
      title: String(title ?? 'Notification'),
      description: String(description ?? ''),
      priority: priority == null ? '' : String(priority).toUpperCase(),
      createdAt: createdAt ?? null,
    };
  });
};
