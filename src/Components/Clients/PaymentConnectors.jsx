import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  ShieldCheck,
  WalletCards,
} from 'lucide-react';
import { toast } from 'sonner';

import { paymentGatewayService } from '../../Services/apiService';

const PROVIDERS = [
  { value: 'mtn', label: 'MTN Mobile Money', country: 'CI' },
  { value: 'wave', label: 'Wave', country: 'CI' },
  { value: 'orange', label: 'Orange Money', country: 'CI' },
  { value: 'moov', label: 'Moov Money / Flooz', country: 'TG' },
];

const providerLabel = (value) =>
  PROVIDERS.find((provider) => provider.value === value)?.label || value;

const validateConnectorUrl = (value) => {
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      (url.pathname && url.pathname !== '/')
    ) {
      return false;
    }
    return Boolean(url.hostname);
  } catch {
    return false;
  }
};

export default function PaymentConnectors({
  restaurantId,
  restaurantName,
}) {
  const [provider, setProvider] = useState('mtn');
  const [environment, setEnvironment] = useState('test');
  const [merchantAccountId, setMerchantAccountId] = useState('demo-ci-mtn');
  const [connectorUrl, setConnectorUrl] = useState(
    'https://assumed-compaq-tennessee-dependent.trycloudflare.com'
  );
  const [connectorToken, setConnectorToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    setConnectorToken('');
    setShowToken(false);
    setFieldErrors({});
    setGeneralError('');
    setConfirmation(null);
    return () => setConnectorToken('');
  }, [restaurantId]);

  const country = PROVIDERS.find((item) => item.value === provider)?.country;
  const numericOwnerId =
    typeof restaurantId === 'number'
      ? restaurantId
      : typeof restaurantId === 'string' && /^\d+$/.test(restaurantId)
      ? Number(restaurantId)
      : null;
  const canSave = numericOwnerId !== null && !isSaving;

  const clearSensitiveState = () => {
    setConnectorToken('');
    setShowToken(false);
  };

  const handleProviderChange = (value) => {
    setProvider(value);
    const walletByProvider = {
      mtn: 'demo-ci-mtn',
      wave: 'demo-ci-wave',
      orange: 'demo-ci-orange',
      moov: 'demo-tg-moov',
    };
    setMerchantAccountId(walletByProvider[value]);
    setConnectorToken('');
    setShowToken(false);
    setConfirmation(null);
    setFieldErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError('');
    setConfirmation(null);

    if (!numericOwnerId) return;

    const nextErrors = {};
    if (!merchantAccountId.trim()) {
      nextErrors.merchantAccountId = 'Merchant wallet ID is required';
    }
    if (!connectorUrl.trim()) {
      nextErrors.connectorUrl = 'Connector HTTPS origin is required';
    } else if (!validateConnectorUrl(connectorUrl)) {
      nextErrors.connectorUrl =
        'Enter an HTTPS origin with no path, query, fragment, credentials, or custom port';
    }
    if (!connectorToken) {
      nextErrors.connectorToken = 'Connector token is required';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    try {
      const payload = await paymentGatewayService.saveConnector({
        restaurantId: numericOwnerId,
        country,
        provider,
        environment,
        merchantAccountId: merchantAccountId.trim(),
        connectorUrl: connectorUrl.trim(),
        connectorToken,
      });
      const data = payload?.data || {};
      setConfirmation({
        country: data.country || country,
        provider: data.provider || provider,
        environment: data.environment || environment,
        merchantAccountId:
          data.merchant_account_id || merchantAccountId.trim(),
        enabled: Boolean(data.enabled),
      });
      clearSensitiveState();
      toast.success('Payment connector saved');
    } catch (error) {
      const status = error?.response?.status;
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to save payment connector';

      if (status === 400) {
        const nextErrors = {};
        const lower = message.toLowerCase();
        if (
          lower.includes('merchant') ||
          lower.includes('wallet') ||
          lower.includes('merchant_account_id')
        ) {
          nextErrors.merchantAccountId = message;
        } else if (
          lower.includes('origin') ||
          lower.includes('connector_url') ||
          lower.includes('url')
        ) {
          nextErrors.connectorUrl = message;
        } else if (
          lower.includes('token') ||
          lower.includes('secret')
        ) {
          nextErrors.connectorToken = message;
        } else {
          setGeneralError(message);
        }
        setFieldErrors(nextErrors);
      } else if (status === 401 || status === 403) {
        setGeneralError(
          `${message}. Sign in again or use an authorized platform-admin account.`
        );
      } else if (status === 404) {
        setGeneralError(
          `${message}. Verify that the ID is the active restaurant owner's numeric user_id in the same deployment.`
        );
      } else if (status === 503) {
        setGeneralError(
          `${message}. If this reports unavailable gateway encryption, send it to the backend deployment owner to check TRIAXX_GATEWAY_ENCRYPTION_KEY.`
        );
      } else {
        setGeneralError(message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-7 max-w-[920px]">
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white px-5 py-5 shadow-[0_8px_30px_rgba(31,41,55,0.07)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#6A1B9A] to-[#D32F2F] text-white shadow-sm">
              <WalletCards className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
                Payment Connectors
              </h2>
              <p className="mt-0.5 text-sm text-gray-500">
                Configure a mobile-money gateway for this restaurant
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400">
              Restaurant
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-gray-800">
              {restaurantName || '—'}
            </p>
          </div>
          <span className="h-8 w-px bg-gray-200" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400">
              Owner ID
            </p>
            <p className="mt-0.5 text-sm font-bold text-gray-800">
              {numericOwnerId ?? 'Missing'}
            </p>
          </div>
        </div>
      </div>

      {!numericOwnerId && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-none" />
          <span>Link a restaurant owner to configure payment connectors</span>
        </div>
      )}

      {generalError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {generalError}
        </div>
      )}

      {confirmation && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-green-600" />
            <div>
              <p className="font-bold text-green-800">
                Saved · awaiting restaurant owner activation
              </p>
              <p className="mt-1 text-sm text-green-900">
                {providerLabel(confirmation.provider)} · {confirmation.country} ·{' '}
                {String(confirmation.environment).toUpperCase()} · Wallet{' '}
                {confirmation.merchantAccountId}
              </p>
            </div>
          </div>
          <p className="ml-8 mt-2 text-xs text-green-800">
            Replacing this restaurant, country, provider, and mode saves it as
            disabled again. The restaurant owner must recheck and enable it
            after replacement.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gray-100 bg-white p-5 shadow-[0_12px_35px_rgba(31,41,55,0.08)] sm:p-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_240px]">
          <fieldset>
            <legend className="mb-3 text-sm font-bold text-gray-900">
              Payment provider
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PROVIDERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleProviderChange(item.value)}
                  disabled={!numericOwnerId || isSaving}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all ${
                    provider === item.value
                      ? 'border-purple-500 bg-purple-50 shadow-[0_0_0_2px_rgba(106,27,154,0.08)]'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <span
                    className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg text-xs font-black ${
                      provider === item.value
                        ? 'bg-gradient-to-br from-[#6A1B9A] to-[#D32F2F] text-white'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.value.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-gray-900">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold text-gray-500">
                      {item.country === 'CI' ? 'Côte d’Ivoire' : 'Togo'} · {item.country}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-bold text-gray-900">
              Environment
            </legend>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-1.5">
              <div className="grid grid-cols-2 gap-1">
                {['test', 'live'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setEnvironment(mode);
                      setConfirmation(null);
                    }}
                    disabled={!numericOwnerId || isSaving}
                    className={`rounded-lg px-3 py-2.5 text-sm font-bold transition-all ${
                      environment === mode
                        ? mode === 'test'
                          ? 'bg-amber-400 text-amber-950 shadow-sm'
                          : 'bg-red-600 text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {mode.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-gray-500">
              Demo setup defaults to TEST. The selected mode is saved with the connector.
            </p>
          </fieldset>
        </div>

        <div className="my-6 h-px bg-gray-100" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-800">
              <WalletCards className="h-4 w-4 text-purple-600" />
              Merchant wallet ID
            </span>
            <input
              type="text"
              value={merchantAccountId}
              onChange={(event) => setMerchantAccountId(event.target.value)}
              disabled={!numericOwnerId || isSaving}
              placeholder={
                provider === 'mtn'
                  ? 'demo-ci-mtn'
                  : provider === 'wave'
                  ? 'demo-ci-wave'
                  : provider === 'orange'
                  ? 'demo-ci-orange'
                  : 'demo-tg-moov'
              }
              className="h-[48px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm font-medium text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {fieldErrors.merchantAccountId && (
              <span className="mt-1.5 block text-sm text-red-600">
                {fieldErrors.merchantAccountId}
              </span>
            )}
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-800">
              <Globe2 className="h-4 w-4 text-purple-600" />
              Connector HTTPS origin
            </span>
            <input
              type="url"
              value={connectorUrl}
              onChange={(event) => setConnectorUrl(event.target.value)}
              disabled={!numericOwnerId || isSaving}
              placeholder="https://connector.example.com"
              className="h-[48px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm font-medium text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {fieldErrors.connectorUrl && (
              <span className="mt-1.5 block text-sm text-red-600">
                {fieldErrors.connectorUrl}
              </span>
            )}
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-800">
              <ShieldCheck className="h-4 w-4 text-purple-600" />
              Connector token
            </span>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={connectorToken}
                onChange={(event) => setConnectorToken(event.target.value)}
                disabled={!numericOwnerId || isSaving}
                placeholder={`<demo-secret>-${provider}`}
                className="h-[48px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 pr-12 text-sm font-medium text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-100 disabled:cursor-not-allowed disabled:opacity-60"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowToken((visible) => !visible)}
                disabled={!numericOwnerId}
                aria-label={showToken ? 'Hide connector token' : 'Show connector token'}
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-purple-700"
              >
                {showToken ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
            {fieldErrors.connectorToken && (
              <span className="mt-1.5 block text-sm text-red-600">
                {fieldErrors.connectorToken}
              </span>
            )}
          </label>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-gray-500">
            The connector operator supplies the origin and token.
          </p>
          <button
            type="submit"
            disabled={!canSave}
            className="flex min-h-[46px] min-w-[210px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A1B9A] to-[#D32F2F] px-6 py-3 text-base font-bold text-white shadow-[0_8px_20px_rgba(106,27,154,0.18)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(106,27,154,0.24)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {isSaving && <Loader2 className="h-5 w-5 animate-spin" />}
            {isSaving ? 'Saving…' : `Save ${environment.toUpperCase()} connector`}
          </button>
        </div>
      </form>
    </div>
  );
}
