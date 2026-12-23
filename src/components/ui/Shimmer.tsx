interface SkeletonBoxProps {
  className?: string;
  style?: React.CSSProperties;
}

export function SkeletonBox({ className = '', style }: SkeletonBoxProps) {
  return <div className={`hd-shimmer rounded-[8px] ${className}`} style={style} />;
}

export function AdsSkeleton() {
  return (
    <div className="flex flex-col items-center">
      <div className="w-full px-[18px]">
        <SkeletonBox className="h-[180px] w-full rounded-[12px]" />
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBox key={i} className="h-2 w-2 rounded-full" />
        ))}
      </div>
    </div>
  );
}

export function CategoriesSkeleton() {
  return (
    <div className="no-scrollbar flex h-[120px] gap-[15px] overflow-x-auto px-[15px]">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex w-[90px] shrink-0 flex-col items-center justify-center rounded-[16px] bg-white p-2"
        >
          <SkeletonBox className="h-[50px] w-[50px] rounded-full" />
          <SkeletonBox className="mt-2 h-3 w-[50px] rounded-[6px]" />
        </div>
      ))}
    </div>
  );
}

export function StoresListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="no-scrollbar flex h-[300px] gap-4 overflow-x-auto px-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="my-[10px] flex h-[280px] w-[calc(100%-24px)] min-w-[300px] shrink-0 flex-col rounded-[20px] bg-white shadow-sm"
        >
          <SkeletonBox className="h-[140px] w-full rounded-[20px]" />
          <div className="flex flex-1 flex-col justify-between p-3">
            <SkeletonBox className="h-5 w-[150px]" />
            <div className="flex items-center gap-2">
              <SkeletonBox className="h-6 w-[60px] rounded-[8px]" />
              <SkeletonBox className="h-4 w-[50px]" />
              <SkeletonBox className="h-4 w-[50px]" />
            </div>
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-[18px] w-[120px]" />
              <SkeletonBox className="h-6 w-[60px] rounded-[10px]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ItemsListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2 px-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-[16px] bg-white p-3"
        >
          <div className="flex flex-1 flex-col gap-2">
            <SkeletonBox className="h-[18px] w-[140px]" />
            <SkeletonBox className="h-[14px] w-full" />
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-[18px] w-[60px]" />
              <SkeletonBox className="h-9 w-9 rounded-full" />
            </div>
          </div>
          <SkeletonBox className="h-[80px] w-[80px] shrink-0 rounded-[12px]" />
        </div>
      ))}
    </div>
  );
}

export function StorePageSkeleton() {
  return (
    <div dir="rtl" className="min-h-full bg-[#F5F5F5]">
      <SkeletonBox className="h-[220px] w-full rounded-none rounded-b-[30px]" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <SkeletonBox className="h-6 w-[180px]" />
          <SkeletonBox className="h-7 w-[60px] rounded-[10px]" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBox className="h-5 w-5" />
          <SkeletonBox className="h-4 w-[150px]" />
        </div>
        <div className="flex items-center gap-4">
          <SkeletonBox className="h-[26px] w-[70px] rounded-[8px]" />
          <SkeletonBox className="h-[18px] w-[100px]" />
          <SkeletonBox className="h-[18px] w-[80px]" />
        </div>
      </div>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto px-4">
        {[60, 90, 100, 110].map((w, i) => (
          <SkeletonBox
            key={i}
            className="h-9 shrink-0 rounded-[18px]"
            style={{ width: `${w}px` }}
          />
        ))}
      </div>
      <ItemsListSkeleton count={5} />
    </div>
  );
}
