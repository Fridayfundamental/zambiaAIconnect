import React, { useState, useEffect } from 'react';
import { getUserData, getUserTokenUsage } from '../services/firestoreService';
import { BarChart3, Coins, TrendingUp, Image as ImageIcon, FileText, MessageSquare, X } from 'lucide-react';

interface AnalyticsPanelProps {
  userId: string;
  onClose?: () => void;
}

const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ userId, onClose }) => {
  const [userData, setUserData] = useState<any>(null);
  const [tokenUsage, setTokenUsage] = useState<{ total: number; byType: Record<string, number> } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [userId]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [data, usage] = await Promise.all([
        getUserData(userId),
        getUserTokenUsage(userId),
      ]);
      setUserData(data);
      setTokenUsage(usage);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOperationLabel = (type: string) => {
    const labels: Record<string, string> = {
      chat: 'Chat Messages',
      image_upload: 'Image Uploads',
      file_upload: 'File Uploads',
      text_analysis: 'Text Analysis',
    };
    return labels[type] || type;
  };

  const getOperationIcon = (type: string) => {
    if (type === 'chat') return MessageSquare;
    if (type === 'image_upload') return ImageIcon;
    if (type === 'file_upload') return FileText;
    return TrendingUp;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 size={20} className="text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">Analytics</h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} className="text-slate-600" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-slate-400 text-sm">Loading analytics...</div>
          </div>
        ) : (
          <>
            {/* Token Balance */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-100">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Coins size={24} className="text-emerald-600" />
                  <span className="text-sm font-semibold text-slate-600">Available Tokens</span>
                </div>
              </div>
              <div className="text-4xl font-extrabold text-slate-900 mb-2">
                {userData?.credits || 0}
              </div>
              <div className="text-sm text-slate-500">
                Tokens remaining out of your free 100
              </div>
            </div>

            {/* Usage Statistics */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Token Usage Breakdown
              </h3>

              {/* Total Tokens Used */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">Total Tokens Used</span>
                  <TrendingUp size={16} className="text-slate-400" />
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tokenUsage?.total || 0}
                </div>
              </div>

              {/* Breakdown by Type */}
              {tokenUsage && Object.keys(tokenUsage.byType).length > 0 ? (
                <div className="space-y-2">
                  {Object.entries(tokenUsage.byType).map(([type, count]) => {
                    const Icon = getOperationIcon(type);
                    const percentage = tokenUsage.total > 0 
                      ? Math.round((count / tokenUsage.total) * 100) 
                      : 0;
                    
                    return (
                      <div
                        key={type}
                        className="bg-white border border-slate-200 rounded-xl p-4"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Icon size={16} className="text-emerald-600" />
                            <span className="text-sm font-medium text-slate-700">
                              {getOperationLabel(type)}
                            </span>
                          </div>
                          <span className="text-sm font-bold text-slate-900">{count}</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <div className="text-xs text-slate-400 mt-1">{percentage}% of total usage</div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-slate-50 rounded-xl p-8 text-center border border-slate-200">
                  <BarChart3 size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">No usage data yet</p>
                  <p className="text-slate-400 text-xs mt-1">
                    Start chatting to see your analytics
                  </p>
                </div>
              )}
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-900">
                  {100 - (userData?.credits || 0)}
                </div>
                <div className="text-xs text-slate-500 mt-1">Tokens Used</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-600">
                  {userData?.credits || 0}
                </div>
                <div className="text-xs text-slate-500 mt-1">Tokens Remaining</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPanel;

