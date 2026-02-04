import React from 'react';
import { NovelNode, NodeType } from '../types';
import { NODE_LABELS } from '../constants';
import { Icons } from './Icon';

interface TreeItemProps {
  node: NovelNode;
  selectedId: string | null;
  onSelect: (node: NovelNode) => void;
  onToggle: (nodeId: string) => void;
  onAddChild: (parentId: string, type: NodeType) => void;
  onDelete: (nodeId: string) => void;
  depth?: number;
}

export const TreeItem: React.FC<TreeItemProps> = ({ 
  node, 
  selectedId, 
  onSelect, 
  onToggle, 
  onAddChild,
  onDelete,
  depth = 0 
}) => {
  const isSelected = selectedId === node.id;
  const hasChildren = node.children && node.children.length > 0;
  
  // Define icon based on type
  const getIcon = () => {
    switch (node.type) {
      case NodeType.NOVEL: return <Icons.Book className="w-4 h-4 text-vip-gold" />;
      case NodeType.PART: return <Icons.Folder className="w-4 h-4 text-blue-400" />;
      case NodeType.CHAPTER: return <Icons.FileText className="w-4 h-4 text-emerald-400" />;
      case NodeType.ACT: return <Icons.Layout className="w-4 h-4 text-purple-400" />;
      case NodeType.SECTION: return <Icons.Type className="w-4 h-4 text-pink-400" />;
      default: return <Icons.FileText className="w-4 h-4" />;
    }
  };

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Logic to determine child type is handled by parent or simplified here
    // For now, let's just trigger a generic add and let the parent decide valid child type
    // But passing the current node's type helps.
    let childType: NodeType | null = null;
    if (node.type === NodeType.NOVEL) childType = NodeType.PART;
    else if (node.type === NodeType.PART) childType = NodeType.CHAPTER;
    else if (node.type === NodeType.CHAPTER) childType = NodeType.ACT;
    else if (node.type === NodeType.ACT) childType = NodeType.SECTION;

    if (childType) {
        onAddChild(node.id, childType);
    }
  };

  return (
    <div className="select-none">
      <div 
        className={`
          group flex items-center py-1.5 px-2 cursor-pointer transition-all duration-200
          ${isSelected ? 'bg-vip-gold/20 border-r-2 border-vip-gold' : 'hover:bg-white/5'}
        `}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => onSelect(node)}
      >
        <div 
          className="mr-1 p-0.5 rounded hover:bg-white/10 text-gray-400"
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node.id);
          }}
        >
          {hasChildren ? (
            node.isExpanded ? <Icons.ChevronDown size={14} /> : <Icons.ChevronRight size={14} />
          ) : (
            <div className="w-[14px]" />
          )}
        </div>

        <div className="mr-2 opacity-90">
          {getIcon()}
        </div>

        <div className="flex-1 truncate text-sm font-medium text-gray-200">
           <span className="text-xs text-gray-500 mr-2 uppercase tracking-wider">{NODE_LABELS[node.type]}</span>
           {node.title}
        </div>

        {/* Quick Actions on Hover */}
        <div className="hidden group-hover:flex items-center space-x-1 ml-2">
            {node.type !== NodeType.SECTION && (
                <button 
                    onClick={handleAddClick}
                    className="p-1 hover:bg-green-500/20 text-green-400 rounded"
                    title="Thêm mục con"
                >
                    <Icons.Plus size={12} />
                </button>
            )}
            {node.type !== NodeType.NOVEL && (
                 <button 
                 onClick={(e) => { e.stopPropagation(); onDelete(node.id); }}
                 className="p-1 hover:bg-red-500/20 text-red-400 rounded"
                 title="Xóa"
             >
                 <Icons.Trash2 size={12} />
             </button>
            )}
        </div>
      </div>

      {node.isExpanded && hasChildren && (
        <div className="border-l border-white/5 ml-[15px]">
          {node.children.map(child => (
            <TreeItem 
              key={child.id} 
              node={child} 
              selectedId={selectedId}
              onSelect={onSelect}
              onToggle={onToggle}
              onAddChild={onAddChild}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};
