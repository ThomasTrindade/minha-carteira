import { LoadingStatus } from "@/components/loading-status";
import { PageGrid } from "@/components/page-grid";
import { Skeleton } from "@/components/skeleton";

export function PageSkeleton({
  label,
  variant = "cards",
}: {
  label: string;
  variant?: "cards" | "table" | "mercado";
}) {
  return (
    <div className="flex flex-col gap-6">
      <LoadingStatus>{label}</LoadingStatus>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {variant === "mercado" ? (
        <PageGrid>
          <Skeleton className="h-28" />
          <div className="span-md-4 span-xl-3">
            <Skeleton className="h-80" />
          </div>
          <div className="span-md-8 span-xl-9">
            <Skeleton className="h-80" />
          </div>
          <Skeleton className="h-48" />
        </PageGrid>
      ) : variant === "table" ? (
        <PageGrid>
          <Skeleton className="h-28 span-md-6" />
          <Skeleton className="h-40" />
          <Skeleton className="h-64" />
        </PageGrid>
      ) : (
        <PageGrid>
          <Skeleton className="h-28 span-md-6 span-xl-3" />
          <Skeleton className="h-28 span-md-6 span-xl-3" />
          <Skeleton className="h-28 span-md-6 span-xl-3" />
          <Skeleton className="h-28 span-md-6 span-xl-3" />
          <Skeleton className="h-64 span-md-6" />
          <Skeleton className="h-64 span-md-6" />
          <Skeleton className="h-48" />
        </PageGrid>
      )}
    </div>
  );
}
