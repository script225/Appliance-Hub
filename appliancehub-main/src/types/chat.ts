export type KnowledgeMediaKind = 'pdf' | 'image';

export interface ChatKnowledgeMediaItem {
  id: string;
  name: string;
  file_url: string;
  public_url: string;
  mime_type: string;
  kind: KnowledgeMediaKind;
  embedding_status: string;
  in_rag: boolean;
  chunk_count: number;
}

export interface KnowledgeSummary {
  pdfs_in_rag: number;
  images: number;
  total: number;
}

export interface RagExcerpt {
  text: string;
  score: number;
}

export interface AiChatConfig {
  appliance_id: string;
  appliance_name: string;
  bot_name: string;
  bot_welcome: string;
  color: string;
  bot_tone: string;
  image_url?: string | null;
  knowledge_media: ChatKnowledgeMediaItem[];
  knowledge_summary: KnowledgeSummary;
}

export interface AiChatSession {
  session_id: string;
  appliance_id: string;
  bot_name: string;
  bot_welcome: string;
  color: string;
  knowledge_media?: ChatKnowledgeMediaItem[];
  knowledge_summary?: KnowledgeSummary;
}

export interface AiChatMessageResponse {
  session_id: string;
  role: 'assistant';
  content: string;
  rag_used: boolean;
  rag_chunks?: number;
  rag_sources: ChatKnowledgeMediaItem[];
  rag_excerpts: RagExcerpt[];
  knowledge_media: ChatKnowledgeMediaItem[];
  tool_calls_made?: string[];
  pdf_urls?: Record<string, string>;
}

export interface RagStatus {
  total: number;
  indexed: number;
  processing: number;
  failed: number;
  pending?: number;
  chunks_with_embeddings?: number;
  ready_for_chat: boolean;
  lastIndexedAt?: string | null;
}
