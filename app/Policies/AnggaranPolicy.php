<?php

namespace App\Policies;

use App\Models\Anggaran;
use App\Models\User;

class AnggaranPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Anggaran $anggaran): bool
    {
        return $user->canViewAllUnits() || $user->unit_id === $anggaran->unit_id;
    }

    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->isBendaharaUnit();
    }

    public function update(User $user, Anggaran $anggaran): bool
    {
        // RAB yang diajukan atau disetujui terkunci, termasuk untuk admin; yang ditolak boleh direvisi.
        return in_array($anggaran->status, ['draft', 'ditolak'], true)
            && ($user->isAdmin() || ($user->isBendaharaUnit() && $user->unit_id === $anggaran->unit_id));
    }

    public function delete(User $user, Anggaran $anggaran): bool
    {
        return $this->update($user, $anggaran);
    }

    public function ajukan(User $user, Anggaran $anggaran): bool
    {
        return $this->update($user, $anggaran);
    }

    public function approve(User $user, Anggaran $anggaran): bool
    {
        return $user->isPimpinanYayasan() && $anggaran->status === 'diajukan';
    }
}
