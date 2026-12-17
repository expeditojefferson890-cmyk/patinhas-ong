import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Heart, MapPin, ShieldCheck, Share2, PawPrint, ImageDown, Loader2 } from 'lucide-react';
import type { AnimalPublico } from '@/types/publico';

interface PetDetailsModalProps {
  pet: AnimalPublico | null;
  cidade?: string;
  onClose: () => void;
  onAdopt: (pet: AnimalPublico) => void;
}

export function PetDetailsModal({ pet, cidade = 'Araripe/CE', onClose, onAdopt }: PetDetailsModalProps) {
  const [gerandoCartaz, setGerandoCartaz] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!pet) return null;

  const estaDisponivel = pet.status === 'disponivel';
  const raw = pet as unknown as Record<string, unknown>;
  const foto =
    (typeof raw.foto_url === 'string' && raw.foto_url) ||
    (typeof raw.imagem_url === 'string' && raw.imagem_url) ||
    'https://unsplash.com';

  const descricao =
    (typeof raw.descricao === 'string' && raw.descricao) ||
    (typeof raw.historia === 'string' && raw.historia) ||
    (typeof raw.sobre === 'string' && raw.sobre) ||
    '';

  const handleShare = () => {
    const text = `Olha o(a) ${pet.nome} esperando um lar na ONG Patinhas em ${cidade}! 🐾`;
    if (navigator.share) {
      navigator.share({ title: pet.nome, text, url: window.location.href });
    } else {
      navigator.clipboard.writeText(`${text} ${window.location.href}`);
      alert('Link copiado para compartilhar!');
    }
  };

  const gerarCartazStories = async () => {
    setGerandoCartaz(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#07120E';
      ctx.fillRect(0, 0, 1080, 1920);

      const grad = ctx.createRadialGradient(540, 200, 50, 540, 200, 600);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
      grad.addColorStop(1, 'rgba(7, 18, 14, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 900);

      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐾 ONG PATINHAS · PROTEÇÃO ANIMAL', 540, 130);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 74px sans-serif';
      ctx.fillText('PROCURO UM LAR!', 540, 230);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Falha ao carregar imagem'));
        img.src = foto;
      });

      const boxX = 110;
      const boxY = 310;
      const boxW = 860;
      const boxH = 880;
      const radius = 56;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, radius);
      ctx.clip();

      const scale = Math.max(boxW / img.width, boxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(img, boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, radius);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 92px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pet.nome.toUpperCase(), 540, 1320);

      const infoTexto = [pet.especie, pet.porte ? `Porte ${pet.porte}` : '', pet.sexo]
        .filter(Boolean)
        .join('  •  ')
        .toUpperCase();

      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText(infoTexto || 'VACINADO E CASTRADO', 540, 1400);

      ctx.fillStyle = '#D6D3D1';
      ctx.font = '34px sans-serif';
      ctx.fillText(`📍 ${cidade}`, 540, 1475);

      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.roundRect(140, 1570, 800, 130, 65);
      ctx.fill();

      ctx.fillStyle = '#07120E';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('ADOTE NO NOSSO SITE ❤️', 540, 1650);

      ctx.fillStyle = '#A8A29E';
      ctx.font = '30px sans-serif';
      ctx.fillText('patinhas-ong-01.vercel.app', 540, 1775);

      const link = document.createElement('a');
      link.download = `cartaz-adocao-${pet.nome.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      alert('Não foi possível gerar o cartaz desta imagem externa.');
    } finally {
      setGerandoCartaz(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', stiffness: 350, damping: 28 }}
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-emerald-500/30 bg-[#0B1C16] shadow-2xl"
        >
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-stone-200 backdrop-blur-sm transition hover:bg-black hover:text-white"
          >
            <X className="h-5 w-5" />
          </motion.button>

          <div className="relative h-64 w-full bg-stone-900 sm:h-72">
            <img src={foto} alt={pet.nome} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1C16] via-transparent to-transparent" />

            <div className="absolute right-6 bottom-4 left-6 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{pet.nome}</h2>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-stone-300">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  {cidade}
                </p>
              </div>

              {pet.sexo && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 capitalize">
                  {pet.sexo}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-5 p-6">
            <div className="flex flex-wrap gap-2">
              {pet.especie && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-950/80 px-3 py-1 text-xs text-emerald-300 capitalize">
                  <PawPrint className="h-3.5 w-3.5" />
                  {pet.especie}
                </span>
              )}
              {pet.porte && (
                <span className="rounded-lg bg-stone-800/80 px-3 py-1 text-xs text-stone-300 capitalize">
                  Porte {pet.porte}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1 text-xs text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Vacinado e Castrado
              </span>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-stone-400 uppercase">
                Sobre {pet.nome}
              </h3>
              <p className="text-sm leading-relaxed text-stone-300">
                {descricao ||
                  `${pet.nome} está à procura de uma família carinhosa em ${cidade}. É muito dócil e espera uma oportunidade para encher sua casa de alegria!`}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2.5">
                <motion.button
                  whileHover={estaDisponivel ? { scale: 1.01 } : undefined}
                  whileTap={estaDisponivel ? { scale: 0.96 } : undefined}
                  onClick={() => estaDisponivel && onAdopt(pet)}
                  disabled={!estaDisponivel}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-5 py-3.5 font-bold text-stone-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-stone-800 disabled:text-stone-400 disabled:shadow-none"
                >
                  <Heart className="h-5 w-5 shrink-0 fill-current" />
                  {estaDisponivel ? `Quero Adotar ${pet.nome}` : 'Indisponível para adoção'}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={handleShare}
                  title="Compartilhar"
                  className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-stone-800 p-3.5 text-stone-200 transition hover:bg-stone-700"
                >
                  <Share2 className="h-5 w-5" />
                </motion.button>
              </div>

              {estaDisponivel && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={gerarCartazStories}
                    disabled={gerandoCartaz}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-emerald-400/80 transition hover:text-emerald-300 hover:underline disabled:opacity-50"
                  >
                    {gerandoCartaz ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Gerando cartaz...
                      </>
                    ) : (
                      <>
                        <ImageDown className="h-3.5 w-3.5" />
                        Baixar cartaz para Stories / WhatsApp
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
