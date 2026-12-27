<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string|null $sso_sub
 * @property string $name
 * @property string $email
 * @property string $role
 * @property int|null $unit_id
 * @property Carbon|null $email_verified_at
 * @property string|null $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['sso_sub', 'name', 'email', 'password', 'role', 'unit_id', 'email_verified_at'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, SoftDeletes, TwoFactorAuthenticatable;

    public const ROLE_ADMIN = 'admin';

    public const ROLE_PIMPINAN_YAYASAN = 'pimpinan_yayasan';

    public const ROLE_BENDAHARA_YAYASAN = 'bendahara_yayasan';

    public const ROLE_BENDAHARA_UNIT = 'bendahara_unit';

    /** @return BelongsTo<Unit, $this> */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /** Sistem harus selalu punya minimal satu admin. */
    public function adminTerakhir(): bool
    {
        return $this->isAdmin() && self::query()->where('role', self::ROLE_ADMIN)->count() <= 1;
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isPimpinanYayasan(): bool
    {
        return $this->role === self::ROLE_PIMPINAN_YAYASAN;
    }

    public function isBendaharaYayasan(): bool
    {
        return $this->role === self::ROLE_BENDAHARA_YAYASAN;
    }

    public function isBendaharaUnit(): bool
    {
        return $this->role === self::ROLE_BENDAHARA_UNIT;
    }

    /**
     * Peran yang punya pandangan lintas unit (tidak dibatasi ke satu unit).
     */
    public function canViewAllUnits(): bool
    {
        return in_array($this->role, [self::ROLE_ADMIN, self::ROLE_PIMPINAN_YAYASAN, self::ROLE_BENDAHARA_YAYASAN], true);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
