import React, { useEffect, useState } from 'react';
import { useAuth } from '../providers/AuthProvider';
import { getUserTokenUsage } from '../services/firestoreService';
import { BarChart3, TrendingUp, Zap, Image, FileText, MessageSquare, Loader2 } from 'lucide-react';

interface AnalyticsDashboardProps {
  credits: number;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ credits }) => {
  const { user } = useAuth();
  const [tokenUsage, setTokenUsage] = useState<{ total: number; byType: Record<string, number> } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadAnalytics = async () => {
      try {
        const usage = await getUserTokenUsage(user.uid);
        setTokenUsage(usage);
      } catch (error) {
        console.error('Failed to load analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
      </div>
    );
  }

  const usageByType = tokenUsage?.byType || {};
  const totalUsed = tokenUsage?.total || 0;
  const totalAvailable = credits + totalUsed;

  const stats = [
    {
      label: 'Available Tokens',
      value: credits,
      icon: Zap,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      label: 'Tokens Used',
      value: totalUsed,
      icon: TrendingUp,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      label: 'Total Earned',
      value: totalAvailable,
      icon: BarChart3,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ];

  const typeStats = [
    {
      type: 'chat',
      label: 'Chat Messages',
      icon: MessageSquare,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      type: 'image_upload',
      label: 'Image Uploads',
      icon: Image,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      type: 'file_upload',
      label: 'File Uploads',
      icon: FileText,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Analytics Dashboard</h1>
          <p className="text-slate-500">Track your token usage and activity</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl ${stat.bgColor} flex items-center justify-center`}>
                    <Icon className={`${stat.color}`} size={24} />
                  </div>
                </div>
                <div className="text-3xl font-bold text-slate-900 mb-1">{stat.value}</div>
                <div className="text-sm text-slate-500">{stat.label}</div>
              </div>
            );
          })}
        </div>

        {/* Usage by Type */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Usage by Category</h2>
          <div className="space-y-4">
            {typeStats.map((stat) => {
              const Icon = stat.icon;
              const count = usageByType[stat.type] || 0;
              const percentage = totalUsed > 0 ? (count / totalUsed) * 100 : 0;

              return (
                <div key={stat.type}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                        <Icon className={stat.color} size={20} />
                      </div>
                      <span className="font-semibold text-slate-700">{stat.label}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-slate-500">{percentage.toFixed(1)}%</span>
                      <span className="font-bold text-slate-900">{count}</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${stat.bgColor.replace('bg-', 'bg-').replace('-50', '-500')}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Usage Chart Placeholder */}
        {totalUsed === 0 && (
          <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-200 text-center">
            <BarChart3 className="mx-auto text-slate-300 mb-4" size={48} />
            <h3 className="text-lg font-semibold text-slate-700 mb-2">No usage data yet</h3>
            <p className="text-slate-500">Start chatting to see your analytics here</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;

