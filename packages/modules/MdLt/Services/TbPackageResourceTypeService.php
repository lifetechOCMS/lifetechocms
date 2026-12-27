<?php
namespace Lt\Modules\MdLt\Services;

use Lt\Modules\MdLt\Models\TbPackageResourceType;
use Lt\Modules\MdLt\Services\LtResponse;

/**
 * TbPackageResourceTypeService
 *
 * Manages shared package resource types (`tb_package_resource_type`) and per-package
 * availability flags (`module`, `theme`, `plugin`, `is_enabled`).
 */
class TbPackageResourceTypeService
{
    private const TOGGLE_MAP = [
        'module'     => 'module',
        'theme'      => 'theme',
        'plugin'     => 'plugin',
        'isEnabled'  => 'isEnabled',
        'is_enabled' => 'isEnabled',
    ];

    protected TbPackageResourceType $model;
    protected string $ltNow;

    public function __construct()
    {
        $this->model = new TbPackageResourceType();
        $this->ltNow = date('Y-m-d H:i:s');
    }

    /**
     * List all resource types with optional search and status filtering.
     */
    public function index(array $payload = []): array
    {
        $rows = $this->model->select()->get();
        if (!is_array($rows)) {
            return [];
        }

        $search = strtolower(trim((string) ($payload['search'] ?? '')));
        $isEnabledFilter = $payload['isEnabled'] ?? null;

        $normalized = [];
        foreach ($rows as $row) {
            $item = $this->normalizeRow($row);

            if ($search !== '') {
                $haystack = strtolower($item['resourceType'] . ' ' . $item['label'] . ' ' . $item['description']);
                if (strpos($haystack, $search) === false) {
                    continue;
                }
            }

            if ($isEnabledFilter !== null && $isEnabledFilter !== '') {
                $want = $this->toFlag($isEnabledFilter);
                if ($item['isEnabled'] !== $want) {
                    continue;
                }
            }

            $normalized[] = $item;
        }

        usort($normalized, static fn (array $a, array $b): int => strcasecmp($a['resourceType'], $b['resourceType']));

        return $normalized;
    }

    /**
     * Fetch globally enabled resource types (`is_enabled = 1`) enabled for the given package type.
     */
    public function getEnabledByPackageType(string $packageType): array
    {
        
        if ($packageType === null) {
            return [];
        }

        $rows = $this->model->select()->where('isEnabled', '=', 1)->andWhere($packageType, '=', 1)->get();

        if (!is_array($rows)) {
            return [];
        }
        $normalized = [];
        foreach ($rows as $row) {
            $item = $this->normalizeRow($row);
                $normalized[] = $item;
        }

        usort($normalized, static fn (array $a, array $b): int => strcasecmp($a['resourceType'], $b['resourceType']));

        return $normalized;
    }

    /**
     * Create a new resource type.
     */
    public function store(array $payload)
    {
        $rawName = (string) ($payload['resourceType'] || '');
        $check = $this->normalizeResourceTypeName($rawName);
        if (!$check['ok']) {
            return LtResponse::json($check['error'], '4000', '100');
        }
        $resourceType = $check['value'];

        $label = trim((string) ($payload['label'] ?? ''));
        $description = trim((string) ($payload['description'] ?? ''));

        if (mb_strlen($label) > 100) {
            return LtResponse::json('Display label must be 100 characters or fewer.', '4000', '100');
        }
        if (mb_strlen($description) > 255) {
            return LtResponse::json('Description must be 255 characters or fewer.', '4000', '100');
        }

        if ($this->existsByName($resourceType)) {
            return LtResponse::json("Resource type \"{$resourceType}\" already exists.", '4009', '100');
        }

        $id = (string) ltId();
        $isEnabled = array_key_exists('isEnabled', $payload)
            ? $this->toFlag($payload['isEnabled'])
            : 1;
        $module = array_key_exists('module', $payload) ? $this->toFlag($payload['module']) : 1;
        $theme = array_key_exists('theme', $payload) ? $this->toFlag($payload['theme']) : 1;
        $plugin = array_key_exists('plugin', $payload) ? $this->toFlag($payload['plugin']) : 1;

        $record = new TbPackageResourceType();
        $record->ltId = $id;
        $record->resourceType = $resourceType;
        $record->label = $label !== '' ? $label : null;
        $record->description = $description;
        $record->isEnabled = $isEnabled;
        $record->module = $module;
        $record->theme = $theme;
        $record->plugin = $plugin;
        $record->createdAt = $this->ltNow;
        $record->updatedAt = $this->ltNow;
        $record->insert();

        return LtResponse::json('Resource type created successfully.', '2001', '200', [
            'ltId'         => $id,
            'resourceType' => $resourceType,
            'label'        => $label,
            'description'  => $description,
            'isEnabled'    => $isEnabled,
            'module'       => $module,
            'theme'        => $theme,
            'plugin'       => $plugin,
            'createdAt'    => $this->ltNow,
            'updatedAt'    => $this->ltNow,
        ]);
    }

    /**
     * Update an existing resource type.
     */
    public function update(string $ltId, array $payload)
    {
        $ltId = trim($ltId);
        $existing = $this->findById($ltId);
        if ($existing === null) {
            return LtResponse::json('Resource type not found.', '4004', '100');
        }

        $rawName = (string) ($payload['resourceType'] ?? $payload['resource_type'] ?? $existing['resourceType']);
        $check = $this->normalizeResourceTypeName($rawName);
        if (!$check['ok']) {
            return LtResponse::json($check['error'], '4000', '100');
        }
        $resourceType = $check['value'];

        $label = array_key_exists('label', $payload)
            ? trim((string) $payload['label'])
            : $existing['label'];
        $description = array_key_exists('description', $payload)
            ? trim((string) $payload['description'])
            : $existing['description'];

        if (mb_strlen($label) > 100) {
            return LtResponse::json('Display label must be 100 characters or fewer.', '4000', '100');
        }
        if (mb_strlen($description) > 255) {
            return LtResponse::json('Description must be 255 characters or fewer.', '4000', '100');
        }

        if ($this->existsByName($resourceType, $ltId)) {
            return LtResponse::json("Resource type \"{$resourceType}\" already exists.", '4009', '100');
        }

        $isEnabled = array_key_exists('isEnabled', $payload) || array_key_exists('is_enabled', $payload)
            ? $this->toFlag($payload['isEnabled'] ?? $payload['is_enabled'])
            : $existing['isEnabled'];
        $module = array_key_exists('module', $payload) ? $this->toFlag($payload['module']) : $existing['module'];
        $theme = array_key_exists('theme', $payload) ? $this->toFlag($payload['theme']) : $existing['theme'];
        $plugin = array_key_exists('plugin', $payload) ? $this->toFlag($payload['plugin']) : $existing['plugin'];

        $record = new TbPackageResourceType();
        $record->resourceType = $resourceType;
        $record->label = $label !== '' ? $label : null;
        $record->description = $description;
        $record->isEnabled = $isEnabled;
        $record->module = $module;
        $record->theme = $theme;
        $record->plugin = $plugin;
        $record->updatedAt = $this->ltNow;
        $record->update('ltId', '=', $ltId);

        return LtResponse::json('Resource type updated successfully.', '2001', '200', [
            'ltId'         => $ltId,
            'resourceType' => $resourceType,
            'label'        => $label,
            'description'  => $description,
            'isEnabled'    => $isEnabled,
            'module'       => $module,
            'theme'        => $theme,
            'plugin'       => $plugin,
            'createdAt'    => $existing['createdAt'],
            'updatedAt'    => $this->ltNow,
        ]);
    }

    /**
     * Toggle a single package flag (`module`, `theme`, `plugin`, or `isEnabled`).
     */
    public function toggleField(string $ltId, string $field)
    {
        $ltId = trim($ltId);
        $fieldKey = trim($field);
        if (!isset(self::TOGGLE_MAP[$fieldKey])) {
            return LtResponse::json('Invalid toggle field. Allowed: module, theme, plugin, isEnabled.', '4000', '100');
        }

        $prop = self::TOGGLE_MAP[$fieldKey];
        $existing = $this->findById($ltId);
        if ($existing === null) {
            return LtResponse::json('Resource type not found.', '4004', '100');
        }

        $current = (int) ($existing[$prop] ?? 0);
        $newVal = $current === 1 ? 0 : 1;

        $record = new TbPackageResourceType();
        $record->{$prop} = $newVal;
        $record->updatedAt = $this->ltNow;
        $record->update('ltId', '=', $ltId);

        return LtResponse::json('Updated successfully.', '2001', '200', [
            'ltId'      => $ltId,
            'field'     => $prop,
            'value'     => $newVal,
            'updatedAt' => $this->ltNow,
        ]);
    }

    /**
     * Delete a resource type by `ltId`.
     */
    public function destroy(string $ltId)
    {
        $ltId = trim($ltId);
        $existing = $this->findById($ltId);
        if ($existing === null) {
            return LtResponse::json('Resource type not found.', '4004', '100');
        }

        $record = new TbPackageResourceType();
        $record->delete('ltId', '=', $ltId);

        return LtResponse::json('Resource type deleted successfully.', '2001', '200', [
            'ltId' => $ltId,
        ]);
    }

    private function findById(string $ltId): ?array
    {
        if ($ltId === '') {
            return null;
        }
        $rows = (new TbPackageResourceType())->select()->where('ltId', '=', $ltId)->get();
        if (!is_array($rows) || count($rows) < 1) {
            return null;
        }
        return $this->normalizeRow($rows[0]);
    }

    private function existsByName(string $name, ?string $excludeLtId = null): bool
    {
        $needle = strtolower(trim($name));
        $rows = (new TbPackageResourceType())->select()->get();
        if (!is_array($rows)) {
            return false;
        }
        foreach ($rows as $row) {
            $item = $this->normalizeRow($row);
            if ($excludeLtId !== null && (string) $item['ltId'] === (string) $excludeLtId) {
                continue;
            }
            if (strtolower($item['resourceType']) === $needle) {
                return true;
            }
        }
        return false;
    }

    /**
     * Normalize spaces, hyphens, and underscores into a PSR-4-safe PascalCase name.
     */
    private function normalizeResourceTypeName(string $raw): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return ['ok' => false, 'error' => 'Resource type name is required.'];
        }

        $parts = preg_split('/[\s\-_]+/', $trimmed, -1, PREG_SPLIT_NO_EMPTY);
        $name = '';
        foreach ($parts as $part) {
            $name .= ucfirst($part);
        }

        if ($name === '' || !preg_match('/^[A-Za-z][A-Za-z0-9]*$/', $name)) {
            return [
                'ok' => false,
                'error' => 'Resource type name must start with a letter and contain only letters, numbers, spaces, hyphens, or underscores.',
            ];
        }

        if (mb_strlen($name) > 100) {
            return ['ok' => false, 'error' => 'Resource type name must be 100 characters or fewer.'];
        }

        return ['ok' => true, 'value' => $name];
    }

    private function normalizeRow($row): array
    {
        $arr = is_array($row) ? $row : (array) $row;
        $resourceType = (string) ($arr['resourceType'] ?? '');
        $label = (string) ($arr['label'] ?? '');
        return [
            'ltId'         => (string) ($arr['ltId'] ?? ''),
            'resourceType' => $resourceType,
            'label'        => $label,
            'displayLabel' => $label !== '' ? $label : $resourceType,
            'description'  => (string) ($arr['description'] ?? ''),
            'isEnabled'    => (int) ($arr['isEnabled'] ?? 1),
            'module'       => (int) ($arr['module'] ?? 0),
            'theme'        => (int) ($arr['theme'] ?? 0),
            'plugin'       => (int) ($arr['plugin'] ?? 0),
            'createdAt'    => (string) ($arr['createdAt'] ?? ''),
            'updatedAt'    => (string) ($arr['updatedAt'] ?? ''),
        ];
    }

    private function toFlag($value): int
    {
        if (is_bool($value)) {
            return $value ? 1 : 0;
        }
        if (is_numeric($value)) {
            return ((int) $value) === 1 ? 1 : 0;
        }
        $str = strtolower(trim((string) $value));
        return in_array($str, ['1', 'true', 'yes', 'on', 'enabled'], true) ? 1 : 0;
    }
}
