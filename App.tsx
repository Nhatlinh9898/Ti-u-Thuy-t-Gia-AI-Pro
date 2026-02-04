import React, { useState, useEffect, useRef } from 'react';
import { NodeType, NovelNode, AIActionType } from './types';
import { NODE_HIERARCHY, SAMPLE_STRUCTURE_PROMPT } from './constants';
import { TreeItem } from './components/TreeItem';
import { ToolsPanel } from './components/ToolsPanel';
import { Icons } from './components/Icon';
import { callGemini, generateStructureJSON } from './services/gemini';
import { GoogleGenAI } from '@google/genai';

// --- UTILS ---
const createNode = (type: NodeType, title: string): NovelNode => ({
  id: Math.random().toString(36).substr(2, 9),
  type,
  title,
  children: [],
  content: '',
  isExpanded: true
});

// Initial dummy data
const initialData: NovelNode = {
  id: 'root-novel',
  type: NodeType.NOVEL,
  title: 'Tiểu Thuyết Mới',
  summary: 'Chưa có tóm tắt',
  content: '',
  isExpanded: true,
  children: []
};

function App() {
  const [rootNode, setRootNode] = useState<NovelNode>(initialData);
  const [selectedNode, setSelectedNode] = useState<NovelNode | null>(rootNode);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showInitModal, setShowInitModal] = useState(true);
  const [initIdea, setInitIdea] = useState('');
  
  // Audio Player State (Voice Studio Pro)
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Recursively update a node in the tree
  const updateNodeInTree = (node: NovelNode, targetId: string, updateFn: (n: NovelNode) => NovelNode): NovelNode => {
    if (node.id === targetId) {
      return updateFn(node);
    }
    return {
      ...node,
      children: node.children.map(child => updateNodeInTree(child, targetId, updateFn))
    };
  };

  const handleSelectNode = (node: NovelNode) => {
    setSelectedNode(node);
  };

  const handleToggleNode = (nodeId: string) => {
    setRootNode(prev => updateNodeInTree(prev, nodeId, n => ({ ...n, isExpanded: !n.isExpanded })));
  };

  const handleAddChild = (parentId: string, type: NodeType) => {
    const newNode = createNode(type, `${type} Mới`);
    setRootNode(prev => updateNodeInTree(prev, parentId, n => ({
      ...n,
      children: [...n.children, newNode],
      isExpanded: true
    })));
  };

  const handleDeleteNode = (nodeId: string) => {
    const deleteRecursive = (nodes: NovelNode[]): NovelNode[] => {
      return nodes.filter(n => n.id !== nodeId).map(n => ({
        ...n,
        children: deleteRecursive(n.children)
      }));
    };
    
    // Check if root is being deleted (not allowed for now, but logical check)
    if (rootNode.id === nodeId) return;

    setRootNode(prev => ({
      ...prev,
      children: deleteRecursive(prev.children)
    }));
    
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
  };

  const handleUpdateContent = (text: string) => {
    if (!selectedNode) return;
    const updated = { ...selectedNode, content: text };
    setSelectedNode(updated); // Optimistic UI
    setRootNode(prev => updateNodeInTree(prev, selectedNode.id, n => ({ ...n, content: text })));
  };

  const handleUpdateTitle = (text: string) => {
    if (!selectedNode) return;
    const updated = { ...selectedNode, title: text };
    setSelectedNode(updated);
    setRootNode(prev => updateNodeInTree(prev, selectedNode.id, n => ({ ...n, title: text })));
  };

  // --- AI EXECUTION LOGIC ---
  const executeAI = async (action: AIActionType, params?: any) => {
    if (!selectedNode) return;
    setIsProcessing(true);

    try {
      let prompt = '';
      let context = `Tiểu thuyết: ${rootNode.title}. Đang ở mục: ${selectedNode.type} - ${selectedNode.title}.`;
      if (selectedNode.summary) context += ` Tóm tắt hiện tại: ${selectedNode.summary}.`;

      switch (action) {
        case AIActionType.WRITE_CONTENT:
          prompt = `
          Bạn là một công cụ viết tiểu thuyết. Hãy viết tiếp nội dung cho node: [${selectedNode.type} -> ${selectedNode.title}].
          Bối cảnh: ${context}
          Yêu cầu:
          - Giữ đúng mạch truyện và phong cách.
          - Viết chi tiết, có miêu tả nhân vật, bối cảnh, cảm xúc.
          - Độ dài tối thiểu: 1000 từ (trong bản demo này hãy viết khoảng 300-500 từ chất lượng).
          - Kết thúc mở.
          `;
          break;
        case AIActionType.GENERATE_TITLE:
          prompt = `Bạn là một công cụ đặt tiêu đề tiểu thuyết. Hãy tạo tiêu đề ngắn gọn và hấp dẫn cho node: [${selectedNode.type}]. Nội dung tóm tắt: ${selectedNode.summary || selectedNode.content || "Chưa có nội dung"}. Chỉ trả về duy nhất 1 tiêu đề hay nhất, không ngoặc kép.`;
          break;
        case AIActionType.SUMMARIZE:
           prompt = `
           Bạn là một công cụ tóm tắt tiểu thuyết. Hãy tóm tắt nội dung cho node: [${selectedNode.type} -> ${selectedNode.title}].
           Nội dung cần tóm tắt:
           ${selectedNode.content || "Chưa có nội dung chi tiết, hãy bịa một tóm tắt dựa trên tiêu đề."}
           
           Yêu cầu:
           - Tóm tắt súc tích trong 3–5 câu.
           - Xuất ra dưới dạng JSON: { "TomTat": "..." }
           `;
           break;
        case AIActionType.GENERATE_ENDING:
            prompt = `
            Bạn là một công cụ viết tiểu thuyết. Hãy viết đoạn kết cho node: [${selectedNode.type} -> ${selectedNode.title}].
            Yêu cầu:
            - Kết thúc súc tích.
            - Viết thêm đoạn dẫn chuyện 2–3 câu để mở sang mục tiếp theo.
            - Xuất ra JSON: { "KetThuc": "...", "DanChuyen": "..." }
            `;
            break;
        default:
          prompt = `Hỗ trợ tôi viết tiểu thuyết phần ${selectedNode.title}`;
      }

      const result = await callGemini(action, prompt);

      // Handle Result
      if (action === AIActionType.WRITE_CONTENT) {
         handleUpdateContent((selectedNode.content || '') + '\n\n' + result);
      } else if (action === AIActionType.GENERATE_TITLE) {
         handleUpdateTitle(result.trim());
      } else if (action === AIActionType.SUMMARIZE || action === AIActionType.GENERATE_ENDING) {
         // Attempt to parse JSON
         try {
            const cleanJson = result.replace(/```json/g, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(cleanJson);
            if (parsed.TomTat) {
                // Update summary in node
                 setRootNode(prev => updateNodeInTree(prev, selectedNode.id, n => ({ ...n, summary: parsed.TomTat })));
                 alert(`Đã cập nhật tóm tắt: ${parsed.TomTat}`);
            }
            if (parsed.KetThuc && parsed.DanChuyen) {
                 handleUpdateContent((selectedNode.content || '') + '\n\n' + `*** KẾT THÚC: ${parsed.KetThuc} ***\n\n> DẪN CHUYỆN: ${parsed.DanChuyen}`);
            }
         } catch (e) {
             // Fallback if not JSON
             handleUpdateContent((selectedNode.content || '') + '\n\n' + result);
         }
      }

    } catch (err) {
      alert("AI Processing Error: " + err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInitStructure = async () => {
    if (!initIdea) return;
    setIsProcessing(true);
    try {
        const structure = await generateStructureJSON(initIdea);
        
        // Convert plain JSON to NovelNode structure
        const convertToNode = (item: any, type: NodeType): NovelNode => ({
            id: Math.random().toString(36).substr(2, 9),
            type: type,
            title: item.title,
            summary: item.summary,
            content: '',
            isExpanded: true,
            children: item.parts ? item.parts.map((p:any) => convertToNode(p, NodeType.PART)) :
                      item.chapters ? item.chapters.map((c:any) => convertToNode(c, NodeType.CHAPTER)) : []
        });

        const newRoot: NovelNode = {
            id: 'root-novel',
            type: NodeType.NOVEL,
            title: structure.title || 'Tiểu Thuyết Mới',
            summary: structure.summary,
            content: '',
            isExpanded: true,
            children: structure.parts ? structure.parts.map((p:any) => convertToNode(p, NodeType.PART)) : []
        };
        
        setRootNode(newRoot);
        setSelectedNode(newRoot);
        setShowInitModal(false);
    } catch (e) {
        alert("Không thể tạo cấu trúc: " + e);
    } finally {
        setIsProcessing(false);
    }
  };

  // --- RENDER ---
  return (
    <div className="flex h-screen w-full bg-[#050505] text-gray-200 font-sans overflow-hidden">
      
      {/* INIT MODAL */}
      {showInitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-[#0f172a] border border-vip-gold/30 rounded-2xl shadow-2xl p-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-vip-gold to-transparent"></div>
                <h1 className="text-3xl font-display font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-vip-gold-light to-vip-gold mb-6">
                    KHỞI TẠO VŨ TRỤ TIỂU THUYẾT
                </h1>
                <p className="text-gray-400 text-center mb-8">
                    Nhập ý tưởng cốt lõi của bạn. Linh Master AI sẽ kiến tạo toàn bộ cấu trúc phân cấp ban đầu cho tác phẩm.
                </p>
                <textarea
                    className="w-full h-32 bg-black/30 border border-white/10 rounded-xl p-4 text-white focus:border-vip-gold focus:ring-1 focus:ring-vip-gold outline-none resize-none mb-6"
                    placeholder="Ví dụ: Một thám tử già ở Sài Gòn năm 2050 khám phá ra bí mật về các robot có cảm xúc..."
                    value={initIdea}
                    onChange={(e) => setInitIdea(e.target.value)}
                />
                <div className="flex gap-4 justify-center">
                    <button 
                        onClick={() => setShowInitModal(false)}
                        className="px-6 py-3 rounded-xl border border-white/10 hover:bg-white/5 text-gray-400 font-medium transition-colors"
                    >
                        Bỏ qua, tôi tự tạo
                    </button>
                    <button 
                        onClick={handleInitStructure}
                        disabled={!initIdea || isProcessing}
                        className="px-8 py-3 rounded-xl bg-gradient-to-r from-vip-gold to-yellow-600 text-black font-bold hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all flex items-center"
                    >
                        {isProcessing ? <Icons.RefreshCw className="animate-spin mr-2"/> : <Icons.Sparkles className="mr-2"/>}
                        KÍCH HOẠT SÁNG TẠO
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* LEFT SIDEBAR - STRUCTURE TREE */}
      <div 
        className={`flex-shrink-0 bg-[#080b14] border-r border-white/5 transition-all duration-300 flex flex-col
          ${isSidebarOpen ? 'w-80' : 'w-0 opacity-0 overflow-hidden'}
        `}
      >
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Cấu Trúc Tác Phẩm</h2>
            <button onClick={() => handleAddChild('root-novel', NodeType.PART)} className="text-vip-gold hover:bg-vip-gold/10 p-1 rounded">
                <Icons.Plus size={16} />
            </button>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
            <TreeItem 
                node={rootNode} 
                selectedId={selectedNode?.id || null} 
                onSelect={handleSelectNode}
                onToggle={handleToggleNode}
                onAddChild={handleAddChild}
                onDelete={handleDeleteNode}
            />
        </div>
        {/* Export Area */}
        <div className="p-4 border-t border-white/5">
             <button className="w-full py-2 flex items-center justify-center text-xs font-medium text-gray-400 bg-white/5 rounded hover:bg-white/10 transition-colors">
                <Icons.Download size={14} className="mr-2"/> Xuất Bản (DOCX/PDF)
             </button>
        </div>
      </div>

      {/* CENTER - MAIN EDITOR */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#050505] relative">
        {/* TOP BAR */}
        <div className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-[#050505]/95 backdrop-blur z-10 sticky top-0">
            <div className="flex items-center">
                <button 
                    onClick={() => setSidebarOpen(!isSidebarOpen)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg mr-4"
                >
                    <Icons.Layout size={20} />
                </button>
                {/* Breadcrumbs */}
                <div className="flex items-center text-sm text-gray-500 overflow-hidden whitespace-nowrap mask-image-linear-to-r">
                    <span className="text-vip-gold font-bold mr-2">
                       {selectedNode ? NODE_HIERARCHY[selectedNode.type] || "Kết thúc" : "Chọn mục"}
                    </span>
                    {selectedNode && (
                        <>
                         <Icons.ChevronRight size={14} className="mx-2"/>
                         <span className="truncate max-w-[200px] text-gray-300">{selectedNode.title}</span>
                        </>
                    )}
                </div>
            </div>
            
            <div className="flex items-center space-x-2">
                 {/* Voice Studio Pro Controls */}
                <div className="hidden md:flex items-center bg-white/5 rounded-full px-3 py-1 mr-4 border border-white/5">
                    <span className="text-[10px] font-bold text-gray-500 mr-2 uppercase">Voice Studio Pro</span>
                    <button 
                        onClick={() => setIsPlaying(!isPlaying)}
                        className={`p-1.5 rounded-full ${isPlaying ? 'bg-vip-gold text-black' : 'text-gray-400 hover:text-white'}`}
                    >
                        {isPlaying ? <Icons.Pause size={12}/> : <Icons.Play size={12}/>}
                    </button>
                </div>

                <button className="px-4 py-1.5 bg-vip-gold text-black text-sm font-bold rounded shadow-[0_0_15px_rgba(212,175,55,0.3)] hover:shadow-[0_0_25px_rgba(212,175,55,0.5)] transition-all">
                    Lưu
                </button>
            </div>
        </div>

        {/* EDITOR AREA */}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
            <div className="max-w-4xl mx-auto py-12 px-8 min-h-full">
                {selectedNode ? (
                    <div className="animate-fade-in">
                        <input 
                            type="text" 
                            value={selectedNode.title}
                            onChange={(e) => handleUpdateTitle(e.target.value)}
                            className="w-full bg-transparent text-3xl md:text-4xl font-display font-bold text-white mb-6 outline-none placeholder-gray-700"
                            placeholder="Tiêu đề..."
                        />
                        
                        {selectedNode.summary && (
                            <div className="mb-8 p-4 bg-blue-500/5 border border-blue-500/20 rounded-lg text-sm text-blue-200/80 italic relative group">
                                <div className="absolute top-2 right-2 text-[10px] font-bold text-blue-500 uppercase">Tóm Tắt</div>
                                {selectedNode.summary}
                            </div>
                        )}

                        <textarea
                            value={selectedNode.content}
                            onChange={(e) => handleUpdateContent(e.target.value)}
                            className="w-full min-h-[60vh] bg-transparent text-lg text-gray-300 leading-relaxed outline-none resize-none font-serif placeholder-gray-800"
                            placeholder="Bắt đầu viết hoặc sử dụng AI để sáng tạo..."
                        />
                        
                        {/* Contextual Action Button at bottom of content */}
                        <div className="mt-8 flex justify-center">
                            <button 
                                onClick={() => executeAI(AIActionType.WRITE_CONTENT)}
                                className="group flex items-center px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:border-vip-gold/50 transition-all text-gray-400 hover:text-vip-gold"
                            >
                                <Icons.Feather size={16} className="mr-2 group-hover:animate-bounce" />
                                Viết tiếp đoạn này...
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-600">
                        <Icons.Book size={48} className="mb-4 opacity-20"/>
                        <p className="text-lg">Chọn một chương để bắt đầu sáng tác</p>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR - AI TOOLS */}
      <div className="w-72 flex-shrink-0 border-l border-white/5 bg-[#080b14]">
         <ToolsPanel 
            selectedNode={selectedNode}
            onExecuteAI={executeAI}
            isProcessing={isProcessing}
         />
      </div>

    </div>
  );
}

export default App;
