import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeAdminInbox } from './notificationData.js';

describe('admin inbox response normalization', () => {
  it('normalizes notification fields from the API data envelope', () => {
    const notifications = normalizeAdminInbox({
      success: true,
      data: {
        inbox: [
          {
            Notification_id: 17,
            Notification_Title: 'New employee message',
            Message: 'A new message needs review.',
            Priority: 'high',
            CreatedAt: '2026-12-10T09:00:00.000Z',
          },
        ],
      },
    });

    assert.deepEqual(notifications[0], {
      Notification_id: 17,
      Notification_Title: 'New employee message',
      Message: 'A new message needs review.',
      Priority: 'high',
      CreatedAt: '2026-12-10T09:00:00.000Z',
      id: '17',
      title: 'New employee message',
      description: 'A new message needs review.',
      priority: 'HIGH',
      createdAt: '2026-12-10T09:00:00.000Z',
    });
  });

  it('reports failed or unrecognized inbox responses', () => {
    assert.throws(
      () => normalizeAdminInbox({ success: false, message: 'Not authorized' }),
      /Not authorized/
    );
    assert.throws(() => normalizeAdminInbox({ data: {} }), /notification list/);
  });
});
