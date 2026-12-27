<?php
namespace Lt\Modules\MdLt\Controllers;

use Lt\Modules\MdLt\Services\TbPackageResourceTypeService;
use Lt\Modules\MdLt\Services\LtRequest;
use Lt\Modules\MdLt\Services\LtResponse;

/**
 * TbPackageResourceTypeController
 *
 * REST API controller for managing shared package resource types (`tb_package_resource_type`).
 */
class TbPackageResourceTypeController
{
    /**
     * GET /package-resource-types
     */
    public function index()
    {
        $service = new TbPackageResourceTypeService();
        $rows = $service->index($this->readPayload());
        return LtResponse::json('success', '4220', '200', $rows);
    }

    /**
     * GET /package-resource-types/package/{packageType}
     */
    public function byPackageType()
    {
        $payload = $this->readPayload();
        $rawType = (string) ($payload['packageType'] ?? '');
        $service = new TbPackageResourceTypeService();
        if ($rawType === null) {
            return LtResponse::json('Invalid package type. Allowed: module, theme, plugin.', '4020', '100');
        }
        
        $rows = $service->getEnabledByPackageType($rawType);
        if (empty($rows)) {
            return LtResponse::json('No Resources Found', '4020', '100');
        }
        return LtResponse::json('success', '4220', '200', $rows);
    }

    /**
     * POST /package-resource-types
     */
    public function store()
    {
        $service = new TbPackageResourceTypeService();
        return $service->store($this->readPayload());
    }

    /**
     * PATCH /package-resource-types/{ltId}
     */
    public function update($ltId = null)
    {
        $payload = $this->readPayload();
        $id = (string) ($ltId ?? $payload['ltId'] ?? '');
        $service = new TbPackageResourceTypeService();
        return $service->update($id, $payload);
    }

    /**
     * PATCH /package-resource-types/{ltId}/toggle
     */
    public function toggle($ltId = null)
    {
        $payload = $this->readPayload();
        $id = (string) ($ltId ?? $payload['ltId'] ?? '');
        $field = (string) ($payload['field'] ?? '');
        $service = new TbPackageResourceTypeService();
        return $service->toggleField($id, $field);
    }

    /**
     * DELETE /package-resource-types/{ltId}
     */
    public function destroy($ltId = null)
    {
        $payload = $this->readPayload();
        $id = (string) ($ltId ?? $payload['ltId'] ?? '');
        $service = new TbPackageResourceTypeService();
        return $service->destroy($id);
    }

    private function readPayload(): array
    {
        $request = new LtRequest();
        $rawBody = file_get_contents('php://input');
        $jsonBody = is_string($rawBody) && $rawBody !== '' ? json_decode($rawBody, true) : null;
        $merged = is_array($jsonBody) ? $jsonBody : [];

        foreach (get_object_vars($request) as $key => $val) {
            if ($key !== 'method' && $val !== null) {
                $merged[$key] = $val;
            }
        }

        return $merged;
    }
}
