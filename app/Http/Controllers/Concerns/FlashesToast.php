<?php

namespace App\Http\Controllers\Concerns;

use Inertia\Inertia;

trait FlashesToast
{
    protected function toastSuccess(string $message): void
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);
    }

    protected function toastWarning(string $message): void
    {
        Inertia::flash('toast', ['type' => 'warning', 'message' => $message]);
    }

    /**
     * Pengeluaran tanpa RAB tetap sah (belanja mendadak), tetapi pengguna diberi tahu bahwa EWS tidak menghitungnya.
     */
    protected function toastPengeluaran(string $message, ?int $anggaranId): void
    {
        $anggaranId
            ? $this->toastSuccess($message)
            : $this->toastWarning("{$message} Pengeluaran ini tidak terhubung ke RAB, jadi tidak dihitung dalam realisasi dan status EWS.");
    }

    protected function toastError(string $message): void
    {
        Inertia::flash('toast', ['type' => 'error', 'message' => $message]);
    }
}
