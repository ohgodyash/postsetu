export type SocialPlatform = "facebook" | "instagram";

export type PostStatus =
  | "draft"
  | "scheduled"
  | "publishing"
  | "published"
  | "failed";

export type PostTargetStatus =
  | "pending"
  | "publishing"
  | "published"
  | "failed";

export interface ConnectedAccountPublic {
  id: string;
  user_id: string;
  platform: SocialPlatform;
  external_account_id: string;
  parent_page_id: string | null;
  account_name: string;
  avatar_url: string | null;
  token_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectedAccountRecord extends ConnectedAccountPublic {
  access_token: string;
}

export interface PostRecord {
  id: string;
  user_id: string;
  caption: string;
  media_urls: string[];
  media_type: "text" | "image" | "video";
  scheduled_at: string | null;
  status: PostStatus;
  created_at: string;
  updated_at: string;
}

export interface PostTargetRecord {
  id: string;
  post_id: string;
  connected_account_id: string;
  status: PostTargetStatus;
  external_post_id: string | null;
  error_message: string | null;
  published_at: string | null;
  created_at: string;
}
