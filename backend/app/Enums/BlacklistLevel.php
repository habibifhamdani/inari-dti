<?php

namespace App\Enums;

enum BlacklistLevel: string
{
    case CommentBlocked = 'comment_blocked';
    case UploadBlocked = 'upload_blocked';
    case InteractionBlocked = 'interaction_blocked';
    case FullBan = 'full_ban';

    public function label(): string
    {
        return match ($this) {
            self::CommentBlocked => 'Comment Blocked',
            self::UploadBlocked => 'Upload Blocked',
            self::InteractionBlocked => 'Upload, Vote & Comment Blocked',
            self::FullBan => 'Full Platform Ban',
        };
    }
}
