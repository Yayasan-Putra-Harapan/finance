<?php

namespace App\Console\Commands\Master;

use App\Services\MasterDataClient;
use Illuminate\Console\Command;

class SyncAll extends Command
{
    protected $signature = 'master:sync-all';

    protected $description = 'Sinkronkan seluruh data master (unit, orang tua, siswa, karyawan, vendor, tahun ajaran) dari MDM';

    /** @var list<string> */
    private const COMMANDS = [
        'master:sync-units',
        'master:sync-orang-tua',
        'master:sync-siswa',
        'master:sync-karyawan',
        'master:sync-vendors',
        'master:sync-tahun-ajaran',
    ];

    public function handle(MasterDataClient $client): int
    {
        if (! $client->isConfigured()) {
            $this->error('YAYASAN_MASTER_API_TOKEN / YAYASAN_MASTER_API_URL belum diatur di .env.');

            return self::FAILURE;
        }

        foreach (self::COMMANDS as $command) {
            $exit = $this->call($command);
            if ($exit !== self::SUCCESS) {
                return self::FAILURE;
            }
        }

        return self::SUCCESS;
    }
}
