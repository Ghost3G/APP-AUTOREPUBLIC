'use client';

import { useUi } from '@/src/lib/i18n/ui';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export default function InstallPrompt() {
  const ui = useUi();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    if (standalone) return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (!deferred) {
      setHelp((open) => !open);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === 'accepted') setInstalled(true);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      {help ? (
        <div className="install-pop w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-brand-border bg-brand-surface p-4 text-sm text-brand-heading shadow-card-md">
          <p className="font-semibold">{ui.installApp}</p>
          <p className="mt-2 text-brand-muted">
            {ios ? ui.installIos : ui.installOther}
          </p>
        </div>
      ) : null}
      <button
        type="button"
        onClick={install}
        className="install-float flex items-center gap-2 rounded-full bg-[#F5C400] px-5 py-3 text-sm font-bold text-[#0C4A8A]"
      >
        <Download size={18} />
        {ui.installApp}
      </button>
    </div>
  );
}
