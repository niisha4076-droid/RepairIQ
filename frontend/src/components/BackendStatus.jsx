import { CircleCheck, CircleX, LoaderCircle, RefreshCw } from 'lucide-react';

function BackendStatus({ status, onRetry }) {
  const isConnected = status === 'connected';
  const isChecking = status === 'checking';
  const StatusIcon = isChecking
    ? LoaderCircle
    : isConnected
      ? CircleCheck
      : CircleX;

  return (
    <div
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${
        isConnected
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : isChecking
            ? 'border-slate-200 bg-white text-slate-600'
            : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
      role="status"
      aria-live="polite"
    >
      <StatusIcon
        size={16}
        className={isChecking ? 'animate-spin' : ''}
        aria-hidden="true"
      />
      <span>
        {isChecking
          ? 'Checking backend'
          : isConnected
            ? 'Backend Connected'
            : 'Backend Disconnected'}
      </span>
      {!isConnected && !isChecking && (
        <button
          type="button"
          onClick={onRetry}
          className="ml-1 inline-grid size-6 place-items-center rounded-full transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          aria-label="Retry backend connection"
          title="Retry backend connection"
        >
          <RefreshCw size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default BackendStatus;
