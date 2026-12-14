import React, { useCallback, useEffect, useMemo, useState } from 'react';
import withAdminLayout from '../../Views/AdminPanel/withAdminLayout';
import { toast } from 'sonner';
import {
  Check,
  Eye,
  Loader2,
  Mail,
  Pencil,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { newsletterService } from '../../Services/apiService';

const getSubscribers = (payload) => {
  const data = payload?.data ?? payload;
  const subscribers = Array.isArray(data)
    ? data
    : data?.subscribers ?? data?.Subscribers ?? data?.newsletters;

  if (!Array.isArray(subscribers)) {
    throw new Error('The newsletter API returned an invalid subscriber list.');
  }
  return subscribers;
};

const getSubscriber = (payload) => {
  const subscriber =
    payload?.data?.subscriber ??
    payload?.data?.Subscriber ??
    payload?.data ??
    payload?.subscriber ??
    payload;
  if (!subscriber || typeof subscriber !== 'object' || Array.isArray(subscriber)) {
    throw new Error('The newsletter API returned an invalid subscriber.');
  }
  return subscriber;
};

const getSubscriberId = (subscriber) =>
  subscriber?.NewSletter_id ?? subscriber?.Newsletter_id ?? subscriber?.id;

const isSubscriberActive = (status) =>
  status === true || status === 1 || status === 'true';

function NewsletterPage() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(null);
  const [selectedForDelete, setSelectedForDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await newsletterService.getAll(statusFilter);
      setSubscribers(getSubscribers(payload));
    } catch (error) {
      console.error('Failed to load newsletter subscribers:', error);
      toast.error(error.message || t('newsletterAdmin.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, t]);

  useEffect(() => {
    loadSubscribers();
  }, [loadSubscribers]);

  const visibleSubscribers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return subscribers;
    return subscribers.filter((subscriber) =>
      String(subscriber.Email || '').toLowerCase().includes(query)
    );
  }, [subscribers, search]);

  const openEditor = async (subscriber) => {
    const id = getSubscriberId(subscriber);
    if (id == null) {
      toast.error(t('newsletterAdmin.invalidSubscriber'));
      return;
    }

    try {
      const payload = await newsletterService.getById(id);
      const record = getSubscriber(payload);
      setEditor({
        id: getSubscriberId(record) ?? id,
        email: record.Email || '',
        status: isSubscriberActive(record.Status),
      });
    } catch (error) {
      console.error('Failed to load newsletter subscriber:', error);
      toast.error(error.message || t('newsletterAdmin.detailsFailed'));
    }
  };

  const saveSubscriber = async (event) => {
    event.preventDefault();
    if (!editor || saving) return;
    const email = editor.email.trim();
    if (!email) {
      toast.error(t('newsletterAdmin.emailRequired'));
      return;
    }

    setSaving(true);
    try {
      await newsletterService.update({
        id: editor.id,
        Email: email,
        Status: editor.status,
      });
      toast.success(t('newsletterAdmin.updateSuccess'));
      setEditor(null);
      await loadSubscribers();
    } catch (error) {
      console.error('Failed to update newsletter subscriber:', error);
      toast.error(error.message || t('newsletterAdmin.updateFailed'));
    } finally {
      setSaving(false);
    }
  };

  const toggleSubscriberStatus = async (subscriber) => {
    const id = getSubscriberId(subscriber);
    if (id == null || !subscriber.Email) {
      toast.error(t('newsletterAdmin.invalidSubscriber'));
      return;
    }
    const nextStatus = !isSubscriberActive(subscriber.Status);
    setUpdatingId(id);
    try {
      await newsletterService.update({
        id,
        Email: subscriber.Email,
        Status: nextStatus,
      });
      toast.success(
        nextStatus
          ? t('newsletterAdmin.activated')
          : t('newsletterAdmin.deactivated')
      );
      await loadSubscribers();
    } catch (error) {
      console.error('Failed to update newsletter subscriber status:', error);
      toast.error(error.message || t('newsletterAdmin.updateFailed'));
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteSubscriber = async () => {
    const id = selectedForDelete && getSubscriberId(selectedForDelete);
    if (id == null || deleting) return;
    setDeleting(true);
    try {
      await newsletterService.remove(id);
      toast.success(t('newsletterAdmin.deleteSuccess'));
      setSelectedForDelete(null);
      await loadSubscribers();
    } catch (error) {
      console.error('Failed to delete newsletter subscriber:', error);
      toast.error(error.message || t('newsletterAdmin.deleteFailed'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            {t('newsletterAdmin.title')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('newsletterAdmin.subtitle')}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl bg-purple-50 px-4 py-3 text-sm font-medium text-purple-800">
          <UserRound aria-hidden="true" size={18} />
          {t('newsletterAdmin.subscriberCount', {
            count: subscribers.length,
          })}
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('newsletterAdmin.filterLabel')}>
            {['all', 'active', 'inactive'].map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                aria-pressed={statusFilter === filter}
                className={`rounded-full border px-4 py-2 text-sm font-medium capitalize transition ${
                  statusFilter === filter
                    ? 'border-purple-800 bg-purple-800 text-white'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t(`newsletterAdmin.filters.${filter}`)}
              </button>
            ))}
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('newsletterAdmin.searchPlaceholder')}
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th scope="col" className="px-5 py-4">{t('newsletterAdmin.email')}</th>
                <th scope="col" className="px-5 py-4">{t('newsletterAdmin.status')}</th>
                <th scope="col" className="px-5 py-4 text-right">{t('newsletterAdmin.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="3" className="px-5 py-14 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                    {t('newsletterAdmin.loading')}
                  </td>
                </tr>
              ) : visibleSubscribers.length === 0 ? (
                <tr>
                  <td colSpan="3" className="px-5 py-14 text-center text-gray-500">
                    <Mail className="mx-auto mb-2 text-gray-300" size={26} />
                    {t('newsletterAdmin.empty')}
                  </td>
                </tr>
              ) : (
                visibleSubscribers.map((subscriber, index) => {
                  const id = getSubscriberId(subscriber);
                  const active = isSubscriberActive(subscriber.Status);
                  return (
                    <tr key={id ?? `${subscriber.Email}-${index}`} className="hover:bg-gray-50/70">
                      <td className="px-5 py-4 font-medium text-gray-800">
                        {subscriber.Email || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            active
                              ? 'bg-green-50 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {active
                            ? t('newsletterAdmin.active')
                            : t('newsletterAdmin.inactive')}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditor(subscriber)}
                            aria-label={`${t('newsletterAdmin.edit')} ${subscriber.Email || ''}`}
                            className="rounded-lg p-2 text-gray-500 hover:bg-purple-50 hover:text-purple-700"
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === id}
                            onClick={() => toggleSubscriberStatus(subscriber)}
                            aria-label={`${active ? t('newsletterAdmin.deactivate') : t('newsletterAdmin.activate')} ${subscriber.Email || ''}`}
                            className="rounded-lg p-2 text-gray-500 hover:bg-green-50 hover:text-green-700 disabled:opacity-50"
                          >
                            {updatingId === id ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : active ? (
                              <X size={17} />
                            ) : (
                              <Check size={17} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedForDelete(subscriber)}
                            aria-label={`${t('newsletterAdmin.delete')} ${subscriber.Email || ''}`}
                            className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editor && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveSubscriber}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                {t('newsletterAdmin.editTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label={t('common.close')}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <label className="mb-4 block text-sm font-medium text-gray-700">
              {t('newsletterAdmin.email')}
              <input
                type="email"
                required
                value={editor.email}
                onChange={(event) =>
                  setEditor((current) => ({ ...current, email: event.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
            </label>
            <label className="mb-6 block text-sm font-medium text-gray-700">
              {t('newsletterAdmin.status')}
              <select
                value={editor.status ? 'active' : 'inactive'}
                onChange={(event) =>
                  setEditor((current) => ({
                    ...current,
                    status: event.target.value === 'active',
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              >
                <option value="active">{t('newsletterAdmin.active')}</option>
                <option value="inactive">{t('newsletterAdmin.inactive')}</option>
              </select>
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-800 to-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                <Pencil size={15} />
                {t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedForDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="newsletter-delete-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="newsletter-delete-title" className="text-xl font-semibold text-gray-900">
              {t('newsletterAdmin.deleteTitle')}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {t('newsletterAdmin.deleteConfirm', {
                email: selectedForDelete.Email || '',
              })}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setSelectedForDelete(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={deleteSubscriber}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={16} className="animate-spin" />}
                <Trash2 size={15} />
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const Newsletter = withAdminLayout(NewsletterPage);

export default Newsletter;
