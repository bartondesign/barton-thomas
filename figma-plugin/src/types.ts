export type AssetMode = 'Shared' | 'Themed';
export type WidthValue = 'contained' | 'wide' | 'full';
export type MediaValue = 'center' | 'bottom' | 'full-bleed';

export interface PublishAsset {
  filename: string;
  mimeType: 'image/png';
  base64: string;
}

export interface ProjectDocument {
  path: string;
  slug: string;
  metadata: {
    title: string;
    company: string;
    summary: string;
    year: string;
    role: string;
    disciplines: string[];
    featured: boolean;
    featuredOrder?: number;
    theme: 'light' | 'dark';
    accent: string;
  };
  sections: ProjectSection[];
  source: {
    figmaFileKey?: string;
    frameId: string;
    frameName: string;
  };
}

export interface ProjectSection {
  title: string;
  slug: string;
  blocks: ProjectBlock[];
}

export type ProjectBlock =
  | { type: 'text'; size: 'body' | 'large'; content: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'image'; width: WidthValue; media: MediaValue; alt: string; asset: AssetRefs }
  | { type: 'image-pair'; items: MediaItem[] }
  | { type: 'gallery'; items: MediaItem[] }
  | { type: 'video'; title: string; alt: string; asset: AssetRefs }
  | { type: 'quote'; quote: string; cite: string }
  | { type: 'spacer'; size: 'small' | 'medium' | 'large' };

export interface MediaItem {
  alt: string;
  asset?: AssetRefs;
}

export interface AssetRefs {
  shared?: string;
  light?: string;
  dark?: string;
}

export interface ExportPlanItem {
  filename: string;
  mode: AssetMode;
  theme?: 'light' | 'dark';
  node: SceneNode;
}

export interface ParseResult {
  project?: ProjectDocument;
  exportPlan: ExportPlanItem[];
  warnings: string[];
  errors: string[];
}
