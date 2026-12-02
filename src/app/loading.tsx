export default function Loading() {
  return (
    <main className="min-h-screen animate-pulse px-5 pb-20 pt-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-12 h-8 w-40 rounded bg-[#e8e9e2]" />
        <div className="mb-10 h-16 max-w-xl rounded bg-[#e8e9e2]" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>
              <div className="aspect-[4/4.7] rounded bg-[#e8e9e2]" />
              <div className="mt-4 h-4 w-2/3 rounded bg-[#e8e9e2]" />
              <div className="mt-2 h-3 w-1/2 rounded bg-[#e8e9e2]" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
