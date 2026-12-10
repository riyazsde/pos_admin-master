import React, { useCallback, useEffect, useState } from 'react';
import { Bell, LoaderCircle } from 'lucide-react';
import withAdminLayout from '../../Views/AdminPanel/withAdminLayout';
import { notificationService } from '../../Services/apiService';

const formatNotificationTime = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const getPriorityStyle = (priority) => {
  if (priority === 'CRITICAL') return 'bg-red-100 text-red-700 border-red-200';
  if (priority === 'HIGH') return 'bg-orange-100 text-orange-700 border-orange-200';
  if (priority === 'MEDIUM') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  if (priority === 'LOW') return 'bg-green-100 text-green-700 border-green-200';
  return 'bg-gray-100 text-gray-700 border-gray-200';
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setNotifications(await notificationService.getAdminInbox());
    } catch (loadError) {
      console.error('Admin inbox fetch error:', loadError);
      setError(
        loadError?.response?.data?.message ||
          loadError?.message ||
          'Failed to load notifications.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <div className="w-full mx-auto p-4 lg:p-6 space-y-6 min-h-screen">
      <div className="flex items-center justify-between">
        <h1 className="text-xl lg:text-2xl font-bold text-gray-800">
          Admin Inbox
        </h1>
        <button
          type="button"
          onClick={loadNotifications}
          disabled={isLoading}
          className="text-sm font-medium text-purple-600 hover:text-purple-800 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <LoaderCircle className="w-5 h-5 animate-spin" />
          <span className="ml-2 text-sm">Loading notifications...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={loadNotifications}
            className="text-sm font-medium text-purple-600 hover:text-purple-800"
          >
            Retry
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-2">
          <Bell className="w-8 h-8 text-gray-300" />
          <p className="text-sm">No notifications</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className="flex items-start gap-4 bg-white border border-gray-100 shadow-sm p-4 rounded-xl"
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  ['CRITICAL', 'HIGH'].includes(notification.priority)
                    ? 'bg-red-100 text-red-600'
                    : 'bg-purple-100 text-purple-600'
                }`}
              >
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm font-semibold text-gray-800">
                    {notification.title}
                  </h2>
                  <span className="text-xs text-gray-400 shrink-0">
                    {formatNotificationTime(notification.createdAt)}
                  </span>
                </div>
                {notification.description && (
                  <p className="text-sm text-gray-600 mt-1">
                    {notification.description}
                  </p>
                )}
                {notification.priority && (
                  <span
                    className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getPriorityStyle(
                      notification.priority
                    )}`}
                  >
                    {notification.priority}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default withAdminLayout(Notifications);
