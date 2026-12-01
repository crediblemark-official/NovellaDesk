interface SplashScreenProps {
  visible: boolean
}

export function SplashScreen({ visible }: SplashScreenProps) {
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-100 flex flex-col items-center justify-center bg-white transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <img
          src="/novella-logo.png"
          alt="Penerbit Novella"
          className="h-14 w-auto object-contain"
        />
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
            Novella Desk
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-stone-500">
            Catatan Transaksi &amp; Kalkulator Cetak
          </div>
        </div>
        <div className="mt-2 h-1 w-36 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full w-1/2 animate-[pulse_0.9s_ease-in-out_infinite] rounded-full bg-amber-600" />
        </div>
      </div>
    </div>
  )
}
