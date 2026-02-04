import React, { useState } from 'react';
import { Icons } from './Icon';
import { NovelNode, AIActionType } from '../types';

interface ToolsPanelProps {
  selectedNode: NovelNode | null;
  onExecuteAI: (action: AIActionType, params?: any) => void;
  isProcessing: boolean;
}

export const ToolsPanel: React.FC<ToolsPanelProps> = ({ selectedNode, onExecuteAI, isProcessing }) => {
  const [activeTab, setActiveTab] = useState<'write' | 'struct' | 'style'>('write');

  if (!selectedNode) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-gray-500 p-6 text-center">
        <Icons.Wand2 className="w-12 h-12 mb-4 opacity-20" />
        <p>Chọn một mục trong cây tiểu thuyết để kích hoạt bộ công cụ AI.</p>
      </div>
    );
  }

  const ToolButton = ({ icon: Icon, label, onClick, color = "text-gray-300" }: any) => (
    <button 
      onClick={onClick}
      disabled={isProcessing}
      className={`
        w-full flex items-center p-3 rounded-lg mb-2 transition-all duration-200
        bg-white/5 hover:bg-white/10 border border-white/5 hover:border-vip-gold/30
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
    >
      <div className={`p-2 rounded-md bg-black/30 mr-3 ${color}`}>
        <Icon size={18} />
      </div>
      <span className="text-sm font-medium text-gray-200 text-left flex-1">{label}</span>
      {isProcessing && <Icons.RefreshCw className="animate-spin w-4 h-4 text-gray-500" />}
    </button>
  );

  return (
    <div className="h-full flex flex-col bg-[#0a0a0a] border-l border-white/10">
      <div className="p-4 border-b border-white/10 bg-black/20">
        <h3 className="font-display font-bold text-vip-gold flex items-center">
          <Icons.Sparkles className="mr-2 w-4 h-4" /> TRỢ LÝ AI
        </h3>
        <p className="text-xs text-gray-500 mt-1 truncate">
          Đang hỗ trợ: {selectedNode.title}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        
        {/* TAB NAVIGATION */}
        <div className="flex mb-6 bg-white/5 p-1 rounded-lg">
           <button 
             onClick={() => setActiveTab('write')}
             className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'write' ? 'bg-vip-gold text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
           >
             Sáng Tác
           </button>
           <button 
             onClick={() => setActiveTab('struct')}
             className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === 'struct' ? 'bg-vip-gold text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
           >
             Cấu Trúc
           </button>
        </div>

        {/* CONTENT FOR TABS */}
        {activeTab === 'write' && (
          <div className="space-y-4">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Phát Triển Nội Dung</div>
            
            <ToolButton 
              icon={Icons.Feather} 
              label="Viết Tiếp (20k từ)" 
              color="text-emerald-400"
              onClick={() => onExecuteAI(AIActionType.WRITE_CONTENT)} 
            />
            
            <ToolButton 
              icon={Icons.MoreHorizontal} 
              label="Kết Thúc & Dẫn Chuyện" 
              color="text-blue-400"
              onClick={() => onExecuteAI(AIActionType.GENERATE_ENDING)} 
            />

            <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 mt-6">Công Cụ Bổ Trợ</div>

            <ToolButton 
              icon={Icons.Type} 
              label="Đặt Tiêu Đề Mới" 
              color="text-pink-400"
              onClick={() => onExecuteAI(AIActionType.GENERATE_TITLE)} 
            />
             <ToolButton 
              icon={Icons.FileText} 
              label="Tóm Tắt (JSON)" 
              color="text-orange-400"
              onClick={() => onExecuteAI(AIActionType.SUMMARIZE)} 
            />
          </div>
        )}

        {activeTab === 'struct' && (
          <div className="space-y-4">
             <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Điều Hướng Cốt Truyện</div>
             
             <ToolButton 
              icon={Icons.Layout} 
              label="Sinh Cấu Trúc Con" 
              color="text-purple-400"
              onClick={() => onExecuteAI(AIActionType.GENERATE_STRUCTURE)} 
            />

             <ToolButton 
              icon={Icons.Wand2} 
              label="Gợi Ý Dẫn Nhập (Ẩn Dụ)" 
              color="text-indigo-400"
              onClick={() => onExecuteAI(AIActionType.GENERATE_INTRO)} 
            />

            <ToolButton 
              icon={Icons.RefreshCw} 
              label="Tạo Nhánh Rẽ (Branching)" 
              color="text-yellow-400"
              onClick={() => onExecuteAI(AIActionType.GENERATE_TRANSITION)} 
            />
          </div>
        )}

      </div>
      
      <div className="p-4 border-t border-white/10 bg-black/20">
         <div className="text-xs text-gray-500 text-center">
            Powered by Linh Master AI Core
         </div>
      </div>
    </div>
  );
};
