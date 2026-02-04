import { NodeType } from './types';

export const NODE_HIERARCHY = {
  [NodeType.NOVEL]: NodeType.PART,
  [NodeType.PART]: NodeType.CHAPTER,
  [NodeType.CHAPTER]: NodeType.ACT,
  [NodeType.ACT]: NodeType.SECTION,
  [NodeType.SECTION]: null
};

export const NODE_LABELS = {
  [NodeType.NOVEL]: 'Tiểu Thuyết',
  [NodeType.PART]: 'Phần',
  [NodeType.CHAPTER]: 'Chương',
  [NodeType.ACT]: 'Hồi',
  [NodeType.SECTION]: 'Mục'
};

export const SAMPLE_STRUCTURE_PROMPT = `
Bạn là một kiến trúc sư tiểu thuyết đại tài. Hãy giúp tôi xây dựng cấu trúc chi tiết cho một cuốn tiểu thuyết.
Chủ đề: {{TOPIC}}
Yêu cầu đầu ra: JSON thuần túy, không markdown, không giải thích thêm.
Cấu trúc JSON:
{
  "title": "Tên Tiểu Thuyết",
  "summary": "Tóm tắt chung",
  "children": [
    {
      "type": "PART",
      "title": "Tên Phần 1",
      "summary": "Tóm tắt phần 1",
      "children": [
        {
           "type": "CHAPTER",
           "title": "Tên Chương 1",
           "summary": "Tóm tắt chương 1",
           "children": []
        }
      ]
    }
  ]
}
Hãy tạo ra ít nhất 2 Phần, mỗi phần 2 Chương.
`;
