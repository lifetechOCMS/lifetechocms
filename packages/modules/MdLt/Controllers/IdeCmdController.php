<?php

namespace Lt\Modules\MdLt\Controllers;

use Lt\Modules\MdLt\Services\LtRequest;
use Lt\Modules\MdLt\Services\LtResponse;
use Lt\Modules\MdLt\Services\IdeCmdService;

/**
 * IdeCmdController
 *
 * HTTP controller handling Web CMD API requests for MdMonacoEditor.
 * Keeps request parsing and response shaping separate from CLI execution logic in IdeCmdService.
 */
class IdeCmdController
{
    /**
     * POST /ide/cmd
     *
     * Expects JSON or POST body:
     * {
     *   "command": "git push -u origin main",
     *   "packageName": "MdMonacoEditor",
     *   "activeFile": "Editor.html",
     *   "scope": "root" // or "package"
     * }
     */
    public function execute()
    {
        $payload = $this->readPayload();
        $command = (string) ($payload['command'] ?? '');
        $packageName = (string) ($payload['packageName'] ?? '');
        $activeFile = (string) ($payload['activeFile'] ?? '');
        $scope = (string) ($payload['scope'] ?? 'root');
        $cwd = (string) ($payload['cwd'] ?? '');

        $service = new IdeCmdService();
        $result = $service->execute($command, $packageName, $activeFile, $scope, $cwd);

        if ((int) ($result['statusCode'] ?? 200) !== 200) {
            $httpCode = (int) ($result['statusCode'] === 403 ? 403 : 400);
            http_response_code($httpCode);
            return LtResponse::json(
                $result['output'] ?? 'Command rejected.',
                $httpCode === 403 ? '403' : '400',
                '100',
                $result
            );
        }

        return LtResponse::json(
            $result['ok'] ? 'Command executed' : 'Command returned non-zero exit code',
            '201',
            '200',
            $result
        );
    }

    /**
     * GET /ide/cmd/commands
     *
     * Returns the allowlisted server CLI categories & example commands.
     */
    public function commands()
    {
        $service = new IdeCmdService();
        return LtResponse::json('Allowed IDE commands', '201', '200', $service->getAllowedCatalog());
    }

    /**
     * POST /ide/cmd/complete
     *
     * Returns PHP-jailed filesystem path completions for Web CMD Tab autocomplete.
     */
    public function complete()
    {
        $payload = $this->readPayload();
        $partial = (string) ($payload['partial'] ?? '');
        $cwd = (string) ($payload['cwd'] ?? '');
        $packageName = (string) ($payload['packageName'] ?? '');
        $scope = (string) ($payload['scope'] ?? 'root');
        $dirsOnly = (bool) ($payload['dirsOnly'] ?? false);

        $service = new IdeCmdService();
        $matches = $service->completePath($partial, $cwd, $packageName, $scope, $dirsOnly);

        return LtResponse::json('Completions', '201', '200', ['matches' => $matches]);
    }

    /**
     * Merge LtRequest ($_POST) with raw JSON php://input body.
     */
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
