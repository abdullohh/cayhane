export default function MenuLoading() {
  return (
    <div className="pt-topbar" aria-busy="true">
      <div className="container-page pt-8 lg:pt-16">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton mt-4 h-[24vw] w-3/4 lg:h-40" />
        <div className="mt-10 flex gap-3">{Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-8 w-24" />)}</div>
        <div className="skeleton arch mt-12 aspect-[4/5] w-3/4 md:w-[38%] lg:w-[25%]" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line py-4">
            <div className="skeleton arch-sm h-[76px] w-[60px]" />
            <div className="skeleton h-4 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
