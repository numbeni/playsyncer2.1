import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetActivityLog, getGetActivityLogQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Gamepad2, CheckCircle2, Users, Activity, BarChart3, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { formatPersianTime } from "@/lib/persian";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: activityLog, isLoading: isLoadingLog } = useGetActivityLog({ query: { queryKey: getGetActivityLogQueryKey() } });

  const stats = [
    {
      title: "کل بازی‌ها",
      value: summary?.totalGames,
      icon: Gamepad2,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: "بازی‌های فعال",
      value: summary?.activeGames,
      icon: CheckCircle2,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      title: "مدیران",
      value: summary?.totalAdmins,
      icon: Users,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
    },
    {
      title: "فعالیت‌های اخیر",
      value: summary?.recentActivityCount,
      icon: Activity,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
    },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">داشبورد</h1>
          <p className="text-muted-foreground mt-1">نمای کلی سیستم مدیریت PlaySyncer</p>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-2 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">امروز:</p>
          {isLoadingSummary ? <Skeleton className="h-6 w-32 mt-1" /> : <p className="text-lg font-bold text-foreground">{summary?.persianDate || "درحال بارگذاری..."}</p>}
        </div>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div key={i} variants={item}>
            <Card className="hover-elevate overflow-hidden border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-md ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {isLoadingSummary ? <Skeleton className="h-9 w-16" /> : stat.value ?? 0}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="col-span-1 lg:col-span-2 border-border/50 h-96 flex flex-col items-center justify-center bg-card/50">
          <BarChart3 className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground font-medium">نمودار رشد در فاز بعدی پیاده‌سازی خواهد شد</p>
        </Card>
        <Card className="col-span-1 border-border/50 h-96 flex flex-col overflow-hidden">
          <CardHeader className="border-b border-border/50 bg-card/50 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              آخرین فعالیت‌ها
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            {isLoadingLog ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activityLog && activityLog.length > 0 ? (
              <div className="divide-y divide-border/50">
                {activityLog.map(log => (
                  <div key={log.id} className="p-4 hover:bg-muted/30 transition-colors flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{log.action}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span dir="ltr">{formatPersianTime(log.createdAt)}</span>
                        <span>•</span>
                        <span dir="ltr" className="font-mono text-[10px]">{log.ipAddress || 'IP نامشخص'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
                <Activity className="h-8 w-8 mb-2 opacity-20" />
                <p>هیچ فعالیت اخیری ثبت نشده است.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}