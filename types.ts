export enum NodeType {
  NOVEL = 'NOVEL',
  PART = 'PART',
  CHAPTER = 'CHAPTER',
  ACT = 'ACT',
  SECTION = 'SECTION'
}

export interface NovelNode {
  id: string;
  type: NodeType;
  title: string;
  summary?: string;
  content?: string;
  children: NovelNode[];
  isExpanded?: boolean;
}

export interface GenerationConfig {
  tone: 'lãng mạn' | 'kịch tính' | 'bí ẩn' | 'hài hước' | 'trào phúng' | 'nghiêm túc';
  length: 'ngắn' | 'vừa' | 'dài' | 'rất dài';
  context?: string;
}

export enum AIActionType {
  GENERATE_STRUCTURE = 'GENERATE_STRUCTURE',
  WRITE_CONTENT = 'WRITE_CONTENT',
  SUMMARIZE = 'SUMMARIZE',
  GENERATE_TITLE = 'GENERATE_TITLE',
  GENERATE_ENDING = 'GENERATE_ENDING',
  GENERATE_TRANSITION = 'GENERATE_TRANSITION',
  GENERATE_INTRO = 'GENERATE_INTRO',
}

export interface AIResponse {
  text?: string;
  json?: any;
}
