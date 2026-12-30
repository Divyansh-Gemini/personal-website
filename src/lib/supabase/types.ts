import type {
    CaptureDatePrecision,
    SectionKey,
    SocialPlatform,
} from "@/types/portfolio";

export interface Database {
    public: {
        Tables: {
            admin_users: {
                Row: {
                    user_id: string;
                    email: string;
                    created_at: string;
                };
                Insert: {
                    user_id: string;
                    email: string;
                    created_at?: string;
                };
                Update: {
                    user_id?: string;
                    email?: string;
                    created_at?: string;
                };
                Relationships: [];
            };
            site_sections: {
                Row: {
                    key: SectionKey;
                    title: string;
                    is_visible: boolean;
                    display_order: number;
                    updated_at: string;
                };
                Insert: {
                    key: SectionKey;
                    title: string;
                    is_visible?: boolean;
                    display_order: number;
                    updated_at?: string;
                };
                Update: {
                    key?: SectionKey;
                    title?: string;
                    is_visible?: boolean;
                    display_order?: number;
                    updated_at?: string;
                };
                Relationships: [];
            };
            site_settings: {
                Row: {
                    id: boolean;
                    name: string;
                    professional_title: string;
                    email: string;
                    profile_image_url: string | null;
                    profile_image_path: string | null;
                    profile_image_alt: string;
                    resume_url: string | null;
                    copyright_text: string;
                    site_description: string;
                    hero_headline: string;
                    hero_professional_title: string;
                    hero_description: string;
                    hero_resume_url: string | null;
                    contact_heading: string;
                    contact_description: string;
                    contact_form_heading: string;
                    updated_at: string;
                };
                Insert: {
                    id?: boolean;
                    name: string;
                    professional_title: string;
                    email: string;
                    profile_image_url?: string | null;
                    profile_image_path?: string | null;
                    profile_image_alt?: string;
                    resume_url?: string | null;
                    copyright_text: string;
                    site_description?: string;
                    hero_headline: string;
                    hero_professional_title: string;
                    hero_description: string;
                    hero_resume_url?: string | null;
                    contact_heading?: string;
                    contact_description?: string;
                    contact_form_heading?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: boolean;
                    name?: string;
                    professional_title?: string;
                    email?: string;
                    profile_image_url?: string | null;
                    profile_image_path?: string | null;
                    profile_image_alt?: string;
                    resume_url?: string | null;
                    copyright_text?: string;
                    site_description?: string;
                    hero_headline?: string;
                    hero_professional_title?: string;
                    hero_description?: string;
                    hero_resume_url?: string | null;
                    contact_heading?: string;
                    contact_description?: string;
                    contact_form_heading?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            social_links: {
                Row: {
                    id: string;
                    platform: SocialPlatform;
                    label: string;
                    url: string;
                    sort_order: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    platform: SocialPlatform;
                    label: string;
                    url: string;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    platform?: SocialPlatform;
                    label?: string;
                    url?: string;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            experiences: {
                Row: {
                    id: string;
                    company_name: string;
                    company_logo_url: string | null;
                    company_logo_path: string | null;
                    role: string;
                    start_date: string;
                    end_date: string | null;
                    is_current: boolean;
                    description: string | null;
                    is_visible: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    company_name: string;
                    company_logo_url?: string | null;
                    company_logo_path?: string | null;
                    role: string;
                    start_date: string;
                    end_date?: string | null;
                    is_current?: boolean;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    company_name?: string;
                    company_logo_url?: string | null;
                    company_logo_path?: string | null;
                    role?: string;
                    start_date?: string;
                    end_date?: string | null;
                    is_current?: boolean;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            education: {
                Row: {
                    id: string;
                    institution_name: string;
                    institution_logo_url: string | null;
                    institution_logo_path: string | null;
                    degree: string;
                    field: string | null;
                    start_date: string;
                    end_date: string | null;
                    cgpa: string | null;
                    description: string | null;
                    is_visible: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    institution_name: string;
                    institution_logo_url?: string | null;
                    institution_logo_path?: string | null;
                    degree: string;
                    field?: string | null;
                    start_date: string;
                    end_date?: string | null;
                    cgpa?: string | null;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    institution_name?: string;
                    institution_logo_url?: string | null;
                    institution_logo_path?: string | null;
                    degree?: string;
                    field?: string | null;
                    start_date?: string;
                    end_date?: string | null;
                    cgpa?: string | null;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            projects: {
                Row: {
                    id: string;
                    name: string;
                    slug: string;
                    short_description: string;
                    cover_image_url: string | null;
                    cover_image_path: string | null;
                    cover_image_alt: string | null;
                    technologies: string[];
                    github_url: string | null;
                    live_url: string | null;
                    is_visible: boolean;
                    is_featured: boolean;
                    sort_order: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    slug: string;
                    short_description: string;
                    cover_image_url?: string | null;
                    cover_image_path?: string | null;
                    cover_image_alt?: string | null;
                    technologies?: string[];
                    github_url?: string | null;
                    live_url?: string | null;
                    is_visible?: boolean;
                    is_featured?: boolean;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    slug?: string;
                    short_description?: string;
                    cover_image_url?: string | null;
                    cover_image_path?: string | null;
                    cover_image_alt?: string | null;
                    technologies?: string[];
                    github_url?: string | null;
                    live_url?: string | null;
                    is_visible?: boolean;
                    is_featured?: boolean;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            photos: {
                Row: {
                    id: string;
                    title: string;
                    image_url: string;
                    image_path: string | null;
                    thumbnail_url: string | null;
                    width: number;
                    height: number;
                    description: string | null;
                    location: string | null;
                    capture_date: string | null;
                    capture_date_precision: CaptureDatePrecision | null;
                    capture_time: string | null;
                    camera: string | null;
                    lens: string | null;
                    focal_length: string | null;
                    aperture: string | null;
                    shutter_speed: string | null;
                    iso: string | null;
                    is_visible: boolean;
                    is_featured: boolean;
                    likes_count: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    title?: string;
                    image_url: string;
                    image_path?: string | null;
                    thumbnail_url?: string | null;
                    width?: number;
                    height?: number;
                    description?: string | null;
                    location?: string | null;
                    capture_date?: string | null;
                    capture_date_precision?: CaptureDatePrecision | null;
                    capture_time?: string | null;
                    camera?: string | null;
                    lens?: string | null;
                    focal_length?: string | null;
                    aperture?: string | null;
                    shutter_speed?: string | null;
                    iso?: string | null;
                    is_visible?: boolean;
                    is_featured?: boolean;
                    likes_count?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    title?: string;
                    image_url?: string;
                    image_path?: string | null;
                    thumbnail_url?: string | null;
                    width?: number;
                    height?: number;
                    description?: string | null;
                    location?: string | null;
                    capture_date?: string | null;
                    capture_date_precision?: CaptureDatePrecision | null;
                    capture_time?: string | null;
                    camera?: string | null;
                    lens?: string | null;
                    focal_length?: string | null;
                    aperture?: string | null;
                    shutter_speed?: string | null;
                    iso?: string | null;
                    is_visible?: boolean;
                    is_featured?: boolean;
                    likes_count?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            achievements: {
                Row: {
                    id: string;
                    achievement_date: string;
                    year: number;
                    title: string;
                    organization: string;
                    organization_logo_url: string | null;
                    organization_logo_path: string | null;
                    description: string | null;
                    is_visible: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    achievement_date: string;
                    title: string;
                    organization: string;
                    organization_logo_url?: string | null;
                    organization_logo_path?: string | null;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    achievement_date?: string;
                    title?: string;
                    organization?: string;
                    organization_logo_url?: string | null;
                    organization_logo_path?: string | null;
                    description?: string | null;
                    is_visible?: boolean;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            achievement_media: {
                Row: {
                    id: string;
                    achievement_id: string;
                    image_url: string;
                    image_path: string | null;
                    alt_text: string;
                    caption: string | null;
                    sort_order: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    achievement_id: string;
                    image_url: string;
                    image_path?: string | null;
                    alt_text: string;
                    caption?: string | null;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    achievement_id?: string;
                    image_url?: string;
                    image_path?: string | null;
                    alt_text?: string;
                    caption?: string | null;
                    sort_order?: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "achievement_media_achievement_id_fkey";
                        columns: ["achievement_id"];
                        isOneToOne: false;
                        referencedRelation: "achievements";
                        referencedColumns: ["id"];
                    },
                ];
            };
            contact_messages: {
                Row: {
                    id: string;
                    name: string;
                    email: string;
                    message: string;
                    is_read: boolean;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    email: string;
                    message: string;
                    is_read?: boolean;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    email?: string;
                    message?: string;
                    is_read?: boolean;
                    created_at?: string;
                };
                Relationships: [];
            };
            contact_rate_limits: {
                Row: {
                    identifier_hash: string;
                    submission_date: string;
                    submission_count: number;
                    updated_at: string;
                };
                Insert: {
                    identifier_hash: string;
                    submission_date?: string;
                    submission_count?: number;
                    updated_at?: string;
                };
                Update: {
                    identifier_hash?: string;
                    submission_date?: string;
                    submission_count?: number;
                    updated_at?: string;
                };
                Relationships: [];
            };
        };
        Views: Record<string, never>;
        Functions: {
            is_admin: {
                Args: Record<string, never>;
                Returns: boolean;
            };
            is_section_visible: {
                Args: { p_key: string };
                Returns: boolean;
            };
            submit_contact_message: {
                Args: {
                    p_identifier_hash: string;
                    p_name: string;
                    p_email: string;
                    p_message: string;
                    p_daily_limit?: number;
                };
                Returns: {
                    allowed: boolean;
                    remaining: number;
                    message_id: string | null;
                }[];
            };
            toggle_photo_like: {
                Args: {
                    p_photo_id: string;
                    p_delta: number;
                };
                Returns: number | null;
            };
        };
        Enums: Record<string, never>;
        CompositeTypes: Record<string, never>;
    };
}

export type TableName = keyof Database["public"]["Tables"];
export type TableRow<T extends TableName> = Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends TableName> =
    Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends TableName> =
    Database["public"]["Tables"][T]["Update"];
