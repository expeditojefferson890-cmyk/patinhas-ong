import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Check, QrCode } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function PixBox() {
  const [chavePix, setChavePix] = useState<string>('');
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('chave_pix, pix')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        const raw = data as Record<string, unknown> | null;
        const chave = (raw?.chave_pix as string) || (raw?.pix as string) || '';
        setChavePix(chave);
      });
  }, []);

  const copiarChave = () => {
    if (!chavePix) return;
    navigator.clipboard.writeText(chavePix);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  };

  const qrCodeUrl = chavePix
    ? `https://qrserver.com{encodeURIComponent(chavePix)}`
    : '';

  return (
    <div className="rounded-3xl border border-emerald-500/25 bg-[#0B1C16] p-6 shadow-xl">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        {qrCodeUrl ? (
          <div className="shrink-0 overflow-hidden rounded-2xl border-2 border-emerald-500/40 bg-white p-2 shadow-lg">
            <img src={qrCodeUrl} alt="QR Code PIX ONG Patinhas" className="h-36 w-36 object-contain" />
          </div>
        ) : (
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-stone-800 bg-[#07120E] text-emerald-500/40">
            <QrCode className="h-12 w-12" />
          </div>
        )}

        <div className="w-full flex-1 space-y-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-400 uppercase">
              <QrCode className="h-3.5 w-3.5" />
              PIX Instantâneo
            </span>
            <h3 className="mt-1 text-xl font-extrabold text-white">Apoie a ONG Patinhas</h3>
            <p className="mt-1 text-xs text-stone-400">
              Aponte a câmera do app do seu banco para o QR Code ou copie a chave PIX abaixo.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="flex-1 truncate rounded-xl border border-stone-800 bg-[#07120E] px-4 py-3 font-mono text-sm text-emerald-300 select-all">
              {chavePix || 'Chave PIX em atualização...'}
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={copiarChave}
              disabled={!chavePix}
              className={`flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition disabled:opacity-50 ${
                copiado ? 'bg-emerald-400 text-stone-950' : 'bg-emerald-500 text-stone-950 hover:bg-emerald-400'
              }`}
            >
              {copiado ? (
                <>
                  <Check className="h-4 w-4" />
                  Chave Copiada!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar Chave PIX
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
