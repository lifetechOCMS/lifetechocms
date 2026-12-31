<?php
namespace Lt\Modules\MdLt\Services;

use Lt\Modules\MdLt\Models\TbContent;
use Lt\Modules\MdLt\Models\TbRole;
use Lt\Modules\MdLt\Services\LtResponse;
use Lt\Modules\MdLt\Services\LtRequest;
use Lt\Modules\MdLt\Services\LtSession;
use Lt\Modules\MdLt\Services\TbMenuService;
use Lt\Modules\MdLt\Services\TbPageService;
use Lt\Modules\MdLt\Services\LtFile;
use Lt\Modules\MdLt\Services\CaseConverter; 
use Lt\Modules\MdLt\Services\TbPageContentService; 

use Lt\Modules\MdLt\Models\TbPage;
use Lt\Modules\MdLt\Models\TbPackage;
use Lt\Modules\MdLt\Models\TbPageContent;
use Lt\Modules\MdLt\Services\LtService;
use Lt\Modules\MdLt\Services\TbRoleService;

use DbConnect;
use LtDdm;

/**
 *  RESPONSE CODE 3500 - 3599
 */ 

class TbContentService
{
    protected $contentModel;
    protected $request;
    protected $userId;
    protected $ltNow;
    
    public function __construct(){
        $this->contentModel = new TbContent();
        $this->ltNow = date('Y-m-d H:i:s');
        $this->userId = LtSession::get('ltUid');
        $this->request = new LtRequest;
    }

    
    public function store($model, $isService = false)
    {
        $menuService = new TbMenuService();
        $pageService = new TbPageService();

        // 1. Validate and hydrate $this->contentModel
        if (is_object($model) && ($model->className ?? '') === 'tb_content') {
            $this->contentModel = $model;
        } elseif (is_iterable($model)) {
            foreach ($model as $key => $value) {
                $this->contentModel->$key = $value;
            }
        } else {
            return LtResponse::json("Content Value should be Array or Object", 3502, 100);
        }

        // 2. Safely extract properties (PHP 8.1+ null-safe)
        $contentName         = trim((string) ($this->contentModel->contentName ?? ''));
        $packageName         = trim((string) ($this->contentModel->packageName ?? ''));
        $contentType         = strtolower(trim((string) ($this->contentModel->contentType ?? '')));
        $storeType           = trim((string) ($this->contentModel->storeType ?? ''));
        $pageType            = trim((string) ($this->contentModel->pageType ?? ''));
        $isPage              = $this->contentModel->isPage ?? false;
        $isMenu              = $this->contentModel->isMenu ?? false;
        $additionalPath      = trim((string) ($this->contentModel->additionalPath ?? ''));
        $contentBody         = $this->request->content ?? ($this->contentModel->content ?? '');

        $packageResourceType = trim((string) ($this->contentModel->packageResourceType ?? ''));

        unset(
            $this->contentModel->isPage,
            $this->contentModel->isMenu,
            $this->contentModel->content
        );

        if ($contentName === '') {
            return LtResponse::json("Content name is required.", 3501, 100);
        }

        //Guard against empty packageResourceType for folder-backed package content
        if (in_array($contentType, ['module', 'plugin', 'theme'], true) && $storeType === 'folder' && $packageResourceType === '') {
            return LtResponse::json("Package resource type is required.", 3501, 100);
        }

        // 3. Normalize file extension based on contentType and packageResourceType
        $extension = pathinfo($contentName, PATHINFO_EXTENSION);
        if ($extension === '') {
            if ($contentType === 'module' || $contentType === 'plugin') {
                $contentName .= ($packageResourceType === 'Views') ? '.html' : '.php';
            } elseif ($contentType === 'theme') {
                $contentName .= '.html';
            }
        }

        // 4. Check uniqueness using a clean model instance (prevents query state pollution)
        $checkModel = new TbContent();
        $checkModel->select();
        if ($packageName !== '') {
            $checkModel->where('contentName', '=', $contentName)
                ->andWhere('packageName', '=', $packageName);
        } else {
            $checkModel->where('contentName', '=', $contentName);
        }

        $exist = $checkModel->get();
        if (!empty($exist)) {
            return LtResponse::json("Content {$contentName} record already exists", 3503, 100);
        }

        // 5. Calculate next sortOrder using a clean model instance
        $sortModel = new TbContent();
        $sortModel->select('MAX(sort_order) AS highestSortNo');
        if ($packageName !== '') {
            $sortModel->where('packageName', '=', $packageName);
        }
        $sortModel->get();

        $highestSortNo = $sortModel->responseData[0]->highestSortNo ?? null;
        $highestSortNo = empty($highestSortNo) ? 8 : ((int) $highestSortNo + 8);

        // 6. Check developer role
        $roleModel       = new TbRoleService();
        $developerRoleId = 'accbc87e4b5ce2';
        $roleExist       = $roleModel->roleExist($developerRoleId);

        // 7. Prepare and insert tb_content record
        $contentId                               = ltId();
        $this->contentModel->contentName         = $contentName;
        $this->contentModel->packageResourceType = $packageResourceType;
        $this->contentModel->ltId                = $contentId;
        $this->contentModel->sortOrder           = $highestSortNo;
        $this->contentModel->updatedBy           = $this->userId;
        $this->contentModel->updatedAt           = $this->ltNow;
        $this->contentModel->createdAt           = $this->ltNow;

        if ($roleExist && ($packageResourceType === 'Views' || (($contentType === 'text' || $contentType === 'html') && $isPage))) {
            $this->contentModel->$developerRoleId = 1;
        }

        $this->contentModel->insert();

        if ((int) $this->contentModel->responseCategory !== 200) {
            return $this->contentModel->responseJson();
        }

        // 8. Handle post-insert scaffolding & page/menu registration

        if (in_array(strtolower($contentType), ['module', 'plugin', 'theme'], true)) {

            if ($storeType === 'folder') {
                $path           = $this->buildPackageFilePath($contentType, $packageName, $packageResourceType, $additionalPath);
                $ddmPath        = "packages/{$contentType}s/{$packageName}/ddm";
                $ddmContentName = pathinfo($contentName, PATHINFO_FILENAME);
                $ddmFilename    = "{$ddmContentName}.{$packageResourceType}.lifetech";

                LtFile::path($path, 'yes')->createFile($contentName);
                LtFile::path($ddmPath, 'yes')->createFile($ddmFilename);

                if ($contentType === 'module' || $contentType === 'plugin') {
                    $template = $this->autoCreateTemplate($packageName, $contentName, $packageResourceType, (bool) $isService, $contentType);
                    if ($template) {
                        LtFile::path($path)->writeFile($contentName, $template);
                        LtFile::path($ddmPath)->writeFile($ddmFilename, $template);
                    }
                }
            }

            if ($packageResourceType === 'Views') {
                $contentRoutePath = pathinfo($contentName, PATHINFO_FILENAME);
                $routePath        = "/{$packageName}/{$contentRoutePath}";
                $pageId           = ltId();
                $resolvedPageType = ($contentType === 'theme') ? 'theme' : $pageType;

                $pageModel = [
                    'ltId'        => $pageId,
                    'pageName'    => $contentName,
                    'packageName' => $packageName,
                    'routePath'   => $routePath,
                    'pageType'    => $resolvedPageType,
                    'createdFrom' => $contentType,
                    'updatedAt'   => $this->ltNow,
                    'createdAt'   => $this->ltNow,
                ];

                // Only assign Default.html theme layout to frontend ('theme') pages, NOT 'api' or 'router'
                if ($resolvedPageType === 'theme') {
                    $pageModel['themeLayout']        = 'Default.html';
                    $pageModel['themeLayoutPackage'] = ($contentType === 'theme')
                        ? $packageName
                        : $this->getDefaultThemePackageName();
                }

                if ($roleExist) {
                    $pageModel[$developerRoleId] = 1;
                }

                $pageService->store($pageModel);

                if ($contentType === 'theme' || $pageType !== 'api') {
                    $parentMenu   = $menuService->getMenuId($packageName);
                    $parentMenuId = is_object($parentMenu) ? ($parentMenu->ltId ?? null) : null;

                    $menuModel = [
                        'menuName'     => $contentName,
                        'contentName'  => $contentName,
                        'packageName'  => $packageName,
                        'routePath'    => $routePath,
                        'parentMenuId' => $parentMenuId,
                        'target'       => '_self',
                        'menuLevel'    => '2',
                        'isPublished'  => '1',
                        'publishedAt'  => $this->ltNow,
                        'updatedAt'    => $this->ltNow,
                        'createdAt'    => $this->ltNow,
                    ];

                    if ($roleExist) {
                        $menuModel[$developerRoleId] = 1;
                    }

                    $menuService->store($menuModel);
                }

                $pageContent = [
                    'pageId'        => $pageId,
                    'contentId'     => $contentId,
                    'publishStatus' => 1,
                    'contentType'   => $contentType,
                    'packageName'   => $packageName,
                    'publishSource' => 'content',
                ];

                (new TbPageContentService())->publishPageContent($pageContent);

                if (is_object($this->contentModel->responseData)) {
                    $this->contentModel->responseData->routePath = $routePath;
                    $this->contentModel->responseData->isPublished = 1;
                }
            }

        } elseif ($contentType === 'text' || $contentType === 'html') {
            $lifeContentRoutePath = pathinfo($contentName, PATHINFO_FILENAME);
            $filePath             = 'includes/lifecontents';
            $routePath            = '/' . $lifeContentRoutePath;

            LtFile::path($filePath)->createFile($contentName, $contentBody);

            if ($isMenu) {
                $menuModel = [
                    'menuName'    => $contentName,
                    'contentName' => $contentName,
                    'packageName' => $packageName,
                    'routePath'   => $routePath,
                    'target'      => '_self',
                    'menuLevel'   => '1',
                    'isPublished' => '1',
                    'publishedAt' => $this->ltNow,
                ];

                if ($roleExist) {
                    $menuModel[$developerRoleId] = 1;
                }

                $menuService->store($menuModel);
            }

            if ($isPage) {
                $pageId    = ltId();
                $pageModel = [
                    'ltId'        => $pageId,
                    'pageName'    => $contentName,
                    'packageName' => $packageName,
                    'routePath'   => $routePath,
                    'pageType'    => $pageType,
                    'createdFrom' => 'FromLifeContent',
                    'updatedAt'   => $this->ltNow,
                    'createdAt'   => $this->ltNow,
                ];

                if ($pageType === 'theme') {
                    $pageModel['themeLayout']        = 'Default.html';
                    $pageModel['themeLayoutPackage'] = $this->getDefaultThemePackageName();
                }

                if ($roleExist) {
                    $pageModel[$developerRoleId] = 1;
                }

                $pageService->store($pageModel);

                $pageContent = [
                    'pageId'        => $pageId,
                    'contentId'     => $contentId,
                    'publishStatus' => 1,
                    'contentType'   => $contentType,
                    'packageName'   => $packageName,
                    'publishSource' => 'content',
                ];

                (new TbPageContentService())->publishPageContent($pageContent);

                if (is_object($this->contentModel->responseData)) {
                    $this->contentModel->responseData->routePath = $routePath;
                    $this->contentModel->responseData->isPublished = 1;
                }
            }
        }

        return $this->contentModel->responseJson();
    }
    
    
    
    
/**
 * Safely fetches the active default theme's package name (or null if none is set).
 */
    private function getDefaultThemePackageName(): ?string {
        $packageModel = new TbPackage();
        $defaultTheme = $packageModel->select('package_name')
                                     ->where('packageType', '=', 'theme')
                                     ->andWhere('isThemeDefault', '=', 1)
                                     ->get();
    
        return !empty($defaultTheme) ? ($defaultTheme[0]->packageName ?? null) : null;
    }
    
    /**
     * Helper to build package resource file paths without appending 's' to packageResourceType.
    */
    private function buildPackageFilePath(
        string $contentType,
        string $packageName,
        string $packageResourceType,
        string $additionalPath = ''
    ): string {
        $basePath = "packages/{$contentType}s/{$packageName}/{$packageResourceType}/";
        $trimmedSub = trim(str_replace('\\', '/', $additionalPath), '/');

        return ($trimmedSub !== '') ? ($basePath . $trimmedSub . '/') : $basePath;
    }
    
    //  Moved from TbContentController::show(), upgraded mvcType/themeResourceType -> packageResourceType,
    
    public function show()
    {
        $contentModel = new TbContent();
        $pageModel = new TbPage();
        $contentModel->processRequest();
        $contentType = $contentModel->contentType;
        $packageName = $contentModel->packageName;
        $contentArr = [];

        $contentModel->select();

        if (!empty($contentType)) {
            if ($contentType == 'text') {
                $contentModel->where('contentType', '=', 'text')->orWhere('contentType', '=', 'html');
            } else {
                $contentModel->where('contentType', '=', $contentType);
            }
        }

        if (!empty($packageName)) {
            if (!empty($contentType)) {
                $contentModel->andWhere('packageName', '=', $packageName);
            } else {
                $contentModel->where('packageName', '=', $packageName);
            }
        }

        $contentModel->orderBy('sort_order')->get();

        if (is_array($contentModel->responseData) && !empty($contentModel->responseData)) {
            $needsAnyPageInfo = false;
            foreach ($contentModel->responseData as $data) {
                $typeLower = strtolower((string) ($data->contentType ?? ''));
                if (in_array($typeLower, ['text', 'html'], true) || (($data->packageResourceType ?? '') === 'Views')) {
                    $needsAnyPageInfo = true;
                    break;
                }
            }

            // Batch-load tb_page rows once to avoid N+1 queries and query-state reuse bugs.
            $pageMap = [];
            if ($needsAnyPageInfo) {
                $pageModel->select('package_name, page_name, route_path, theme_layout, theme_layout_package');
                if (!empty($packageName)) {
                    $pageModel->where('packageName', '=', $packageName);
                } elseif (in_array(strtolower((string) $contentType), ['text', 'html'], true)) {
                    $pageModel->where('createdFrom', '=', 'FromLifeContent');
                }
                $pageRows = $pageModel->get();
                if (is_array($pageRows)) {
                    foreach ($pageRows as $p) {
                        $pPkg  = strtolower(trim((string) ($p->packageName ?? '')));
                        $pName = strtolower(trim((string) ($p->pageName ?? '')));
                        if ($pName !== '') {
                            $pageMap["{$pPkg}|{$pName}"] = $p;
                        }
                    }
                }
            }

            foreach ($contentModel->responseData as $data) {
                $typeLower     = strtolower((string) ($data->contentType ?? ''));
                $isLifeContent = in_array($typeLower, ['text', 'html'], true);

                // Load file content if contentType is 'html' or 'text'
                if ($isLifeContent) {
                    $filePath = "includes/lifecontents/" . $data->contentName;
                    if (file_exists($filePath)) {
                        $data->contentBody = file_get_contents($filePath);
                    }
                }

                $needsPageInfo = $isLifeContent || (($data->packageResourceType ?? '') === 'Views');
                if ($needsPageInfo) {
                    $pkgKey      = strtolower(trim((string) ($data->packageName ?? '')));
                    $nameKey     = strtolower(trim((string) ($data->contentName ?? '')));
                    $pageContent = $pageMap["{$pkgKey}|{$nameKey}"] ?? ($pkgKey !== '' ? null : ($pageMap["|{$nameKey}"] ?? null));

                    $contentArr[] = array_merge((array) $data, [
                        'routePath'          => $pageContent->routePath ?? null,
                        'themeLayout'        => $pageContent->themeLayout ?? null,
                        'themeLayoutPackage' => $pageContent->themeLayoutPackage ?? null,
                    ]);
                } else {
                    $contentArr[] = (array) $data;
                }
            }
        }

        $contentModel->responseData = $contentArr;
        return $contentModel->responseJson();
    }

    // Moved from TbContentController::toggleRole().
    public function toggleRole()
    {
        $sqlConnect = DbConnect::dbDriver();
        $contentModel = new TbContent();
        $pageModel = new TbPage();
        $pageContentModel = new TbPageContent();
        $roleService = new TbRoleService();
        $contentModel->processRequest();

        $ltId = trim((string) ($contentModel->ltId ?? ''));
        $roleId = trim((string) ($contentModel->roleId ?? ''));

        if ($ltId === '' || $roleId === '') {
            return LtResponse::json('Content ID and role ID are required', '3512', '100');
        }

        if (!preg_match('/^[A-Za-z0-9_]+$/', $roleId) || !$roleService->roleExist($roleId)) {
            return LtResponse::json('Invalid role specified', '3512', '100');
        }

        $rows = $contentModel->select('package_name, content_name, content_type, package_resource_type')
            ->where('ltId', '=', $ltId)
            ->get();

        if (empty($rows)) {
            return LtResponse::json('Content not found', '3506', '100');
        }

        $contents = $rows[0];
        $publishValue = LtService::getIsValue($contentModel->publishValue);
        $contentType = strtolower((string) ($contents->contentType ?? ''));
        $packageName = $contents->packageName;
        $packageResourceType = trim((string) ($contents->packageResourceType ?? ''));

        if (in_array(strtolower($contentType), ['module', 'plugin', 'theme'], true) && $packageResourceType !== 'Views') {
            return LtResponse::json('Role can only be published for type Views', '3512', '100');
        }

        // Toggle role publishing for content
        $contentModel->updatedBy = $this->userId;
        $contentModel->$roleId = $publishValue;
        $contentModel->update('ltId', '=', $ltId);

        if ($packageName !== null) {
            $pageRows = $pageModel->select('lt_id, route_path')
                ->where('packageName', '=', $packageName)
                ->andWhere('pageName', '=', $contents->contentName)
                ->get();
        } else {
            $pageRows = $pageModel->select('lt_id, route_path')
                ->where('pageName', '=', $contents->contentName)
                ->get();
        }

        $pageContent = !empty($pageRows) ? $pageRows[0] : null;

        // Early return if contentType is text/html without a route/page record
        if (($contentType === 'text' || $contentType === 'html') && !$pageContent) {
            return $contentModel->responseJson();
        }

        // Toggle role publishing for menu & page (column $roleId is validated + backtick-quoted above)
        if ($packageName !== null) {
            $sql = "UPDATE tb_menu SET `{$roleId}` = :roleValue WHERE package_name = :pkgName AND content_name = :contentName";
            $stmt = $sqlConnect->prepare($sql);
            $stmt->execute([
                ':roleValue'   => $publishValue,
                ':pkgName'     => $packageName,
                ':contentName' => $contents->contentName,
            ]);

            $sql = "UPDATE tb_page SET `{$roleId}` = :roleValue WHERE package_name = :pkgName AND page_name = :contentName";
            $stmt = $sqlConnect->prepare($sql);
            $stmt->execute([
                ':roleValue'   => $publishValue,
                ':pkgName'     => $packageName,
                ':contentName' => $contents->contentName,
            ]);
        } else {
            $sql = "UPDATE tb_menu SET `{$roleId}` = :roleValue WHERE content_name = :contentName AND package_name IS NULL";
            $stmt = $sqlConnect->prepare($sql);
            $stmt->execute([
                ':roleValue'   => $publishValue,
                ':contentName' => $contents->contentName,
            ]);

            $sql = "UPDATE tb_page SET `{$roleId}` = :roleValue WHERE page_name = :contentName";
            $stmt = $sqlConnect->prepare($sql);
            $stmt->execute([
                ':roleValue'   => $publishValue,
                ':contentName' => $contents->contentName,
            ]);
        }

        if ($publishValue == 1 && $pageContent) {
            $exist = $pageContentModel->select()
                ->where('contentId', '=', $ltId)
                ->andWhere('pageId', '=', $pageContent->ltId)
                ->get();

            if (empty($exist)) {
                $pageContentModel->ltId = ltId();
                $pageContentModel->contentId = $ltId;
                $pageContentModel->contentType = $contentType;
                $pageContentModel->packageName = $packageName;
                $pageContentModel->publishSource = 'content';
                $pageContentModel->pageId = $pageContent->ltId;
                $pageContentModel->sortOrder = 8;
                $pageContentModel->updatedAt = $this->ltNow;
                $pageContentModel->createdAt = $this->ltNow;
                $pageContentModel->insert();
            }
        }

        return $contentModel->responseJson();
    }

    // Moved from TbContentController::moveContents().
    public function moveContents()
    {
        $currentId = trim((string) ($this->request->currentId ?? ''));
        $currentSortOrderNo = $this->request->currentSortOrderNo ?? null;
        $packageName = trim((string) ($this->request->packageName ?? ''));
        $newSortOrderNo = $this->request->newSortOrderNo ?? null;

        if ($currentId === '' || $packageName === '' || !is_numeric($currentSortOrderNo) || !is_numeric($newSortOrderNo)) {
            return LtResponse::json('Invalid move request parameters', '3504', '100');
        }

        $currentSortOrderNo = (int) $currentSortOrderNo;
        $newSortOrderNo = (int) $newSortOrderNo;
        $step = 8;
        $currPos = $currentSortOrderNo / $step;
        $newPos = $newSortOrderNo / $step;
        $sqlConnect = DbConnect::dbDriver();

        try {
            $sqlConnect->beginTransaction();

            if ($newPos < $currPos) { // Moving UP
                $sql = "UPDATE tb_content
                        SET sort_order = sort_order + :step
                        WHERE sort_order >= :new_order
                          AND sort_order < :current_order
                          AND package_name = :packageName";

                $stmt = $sqlConnect->prepare($sql);
                $stmt->execute([
                    ':new_order'     => $newSortOrderNo,
                    ':current_order' => $currentSortOrderNo,
                    ':step'          => $step,
                    ':packageName'   => $packageName,
                ]);

                $sql2 = "UPDATE tb_content SET sort_order = :newOrder WHERE lt_id = :ltId";
                $stmt2 = $sqlConnect->prepare($sql2);
                $stmt2->execute([
                    ':newOrder' => $newSortOrderNo,
                    ':ltId'     => $currentId,
                ]);
            } elseif ($newPos > $currPos) { // Moving DOWN
                $sql = "UPDATE tb_content
                        SET sort_order = sort_order - :step
                        WHERE sort_order <= :new_order
                          AND sort_order > :current_order
                          AND package_name = :packageName";

                $stmt = $sqlConnect->prepare($sql);
                $stmt->execute([
                    ':new_order'     => $newSortOrderNo,
                    ':current_order' => $currentSortOrderNo,
                    ':step'          => $step,
                    ':packageName'   => $packageName,
                ]);

                $sql2 = "UPDATE tb_content SET sort_order = :newOrder WHERE lt_id = :ltId";
                $stmt2 = $sqlConnect->prepare($sql2);
                $stmt2->execute([
                    ':newOrder' => $newSortOrderNo,
                    ':ltId'     => $currentId,
                ]);
            }

            $sqlConnect->commit();
        } catch (\Throwable $e) {
            if ($sqlConnect->inTransaction()) {
                $sqlConnect->rollBack();
            }
            return LtResponse::json('Failed to move content: ' . $e->getMessage(), '3504', '100');
        }

        return LtResponse::json('content moved successfully', '3501', '200');
    }
    
    
public function update(){
    $this->contentModel->processRequest();
    $this->contentModel->updatedBy = LtSession::get('ltUid');
    
    // check if content exist
    $contentModelCheck = new TbContent();
    $checkContent = $contentModelCheck->select('lt_id, content_name')->where('ltId', '=', $this->request->ltId)->get();
    $contentName = $this->request->contentName;
    if (empty($checkContent)) {
        return LtResponse::json("Content {$contentName} not found", 3553, 100);
    }
    $targetContent = $checkContent[0]->contentName;
    $updateSuccess = $this->contentModel->update('ltId', '=', $checkContent[0]->ltId);

    $newPageType = $this->request->pageType ?? null;
    
    // for life content with content type html or text
    $contentType = $this->request->contentType;
    if($contentType == 'text' || $contentType == 'html'){
        $filePath ="includes/lifecontents";
        $contentBody = $this->request->content;
        $toCheckFileExit = $filePath ."/" . $contentName;
        if (file_exists($toCheckFileExit)) {
            LtFile::path($filePath)->writeFile($contentName, $contentBody);
        }else{
            LtFile::path($filePath)->createFile($contentName, $contentBody);
        }
    }
  
    if (!empty($newPageType)) {
        $pageModel = new TbPage();
        $pageModel->pageType = $newPageType;

        // If the type is not a theme (e.g., report, api), clear the theme layout fields
        if (strtolower($newPageType) !== 'theme') {
            $pageModel->themeLayout = null;
            $pageModel->themeLayoutPackage = null;
        }else{
            // 1. Fetch current page details to inspect existing layout values
            $pageModelCheck = new TbPage();
            $pageResult = $pageModelCheck->select('theme_layout, theme_layout_package')->where('pageName', '=', $targetContent)->get();
            
            $currentPage = !empty($pageResult) ? $pageResult[0] : null;
            
            if (!empty($currentPage->themeLayout)) {
                // Retain the previously assigned theme layout
                $pageModel->themeLayout = $currentPage->themeLayout;
                $pageModel->themeLayoutPackage = $currentPage->themeLayoutPackage;
            } else {
                // No layout exists (e.g. was cleared previously); set system defaults
                $pageModel->themeLayout = 'Default.html'; 
                $pageModel->themeLayoutPackage = $this->getDefaultThemePackageName(); 
            }
        } 
        
        $pageModel->update('pageName', '=', $targetContent);
    }
    return $this->contentModel->responseJson();
}

    public function autoCreate(){
        $sqlConnect = DbConnect::dbDriver();
    
        $tableName   = $this->request->selectedTable ?? null;
        $packageName = $this->request->packageName ?? null;
        $contentType = $this->request->contentType ?? null;
    
        $createModel      = (bool) ($this->request->model ?? false);
        $createController = (bool) ($this->request->controller ?? false);
        $createService    = (bool) ($this->request->service ?? false);
    
        if (empty($tableName) || empty($packageName)) {
            return LtResponse::json('Invalid request parameters.', 3500, 100);
        }
    
        // Escape wildcard characters for LIKE
        $safeTableName = str_replace(['%', '_'], ['\%', '\_'], $tableName);
    
        // Check if table exists
        $stmt = $sqlConnect->prepare("SHOW TABLES LIKE :tableName");
        $stmt->execute([':tableName' => $safeTableName]);
        if (!$stmt->fetch(\PDO::FETCH_NUM)) {
            return LtResponse::json('Table does not exist.', 3507, 100);
        }
    
        // Build content base name from table name
        $parts = explode('_', $tableName);
        $baseName = '';
        foreach ($parts as $part) {
            $baseName .= ucfirst($part);
        }
    
        $contentMap = [];

        if ($createModel) {
            $contentMap['Models'] = $baseName;
        }
        if ($createController) {
            $contentMap['Controllers'] = $baseName . 'Controller';
        }
        if ($createService) {
            $contentMap['Services'] = $baseName . 'Service';
        }
    
        if (empty($contentMap)) {
            return LtResponse::json('Nothing to create.', 3504, 100);
        }
    
        $responses = [];

        foreach ($contentMap as $packageResourceType => $contentName) {
            $storeResponse = $this->store([
                'contentName'         => $contentName,
                'storeType'           => 'folder',
                'packageResourceType' => $packageResourceType,
                'packageName'         => $packageName,
                'contentType'         => $contentType,
                'isPublished'         => 1,
                'description'         => 'Auto Created Content',
            ], $createService);
        
 
            if (is_string($storeResponse)) {
                $storeResponse = json_decode($storeResponse, true);
            }
        
            $responses[] = $storeResponse;
        }
        
        return LtResponse::json('success', 3513, 200, $responses);

    }
    
    public function autoCreateTemplate(string $packageName, string $contentName, string $type, bool $isService = false, string $contentType = 'module'): string {

    $caseConverter = new CaseConverter();

    $extension = pathinfo($contentName, PATHINFO_EXTENSION);
    $fileNameWithNoExt = pathinfo($contentName, PATHINFO_FILENAME);
    $contentType = ucwords($contentType).'s';

    if ($extension !== 'php') return "";

    if ($type === 'Models') {
        return "<?php
namespace Lt\\$contentType\\$packageName\\Models;

class {$fileNameWithNoExt} extends \\LtModel
{

}


";
    }
    // Controller or Service template
    if (in_array($type, ['Controllers', 'Services'], true)) {
        $result = implode('_', array_slice(explode('_', $caseConverter->pascalToSnake($fileNameWithNoExt)), 0, -1));
        $modelName = $caseConverter->snakeToPascal($result);
        $importContent = "";

        if ($type === "Controllers") {
            if ($isService) {
                $importContent = "namespace Lt\\{$contentType}\\{$packageName}\\{$type};

use Lt\\{$contentType}\\{$packageName}\\Services\\{$modelName}Service;
        ";
            } else {
                $importContent = "namespace Lt\\{$contentType}\\{$packageName}\\{$type};
           
           ";
            }
        } else {
            $derivedModelName = preg_replace("/Service$/", "", $fileNameWithNoExt);
            $importContent = "namespace Lt\\{$contentType}\\{$packageName}\\{$type};

use Lt\\{$contentType}\\{$packageName}\\Models\\{$derivedModelName};
        ";
        }

        return "<?php
{$importContent}
class {$fileNameWithNoExt}
{

}

";
    }
    
        if ($type === 'Routes') {
        $shortName   = preg_replace('/^(Md|Plg)/', '', $packageName);
        $routePrefix = str_replace('_', '-', $caseConverter->pascalToSnake($shortName));
        if ($routePrefix === '') {
            $routePrefix = strtolower($packageName);
        }

        return "<?php

/* ===== {$packageName} Routes ===== */
// Replace ExampleController and route paths with your own endpoints before saving/syncing.
// LtRoute::get('/{$routePrefix}', '{$packageName}@ExampleController@index')->name('{$routePrefix}.index');
// LtRoute::get('/{$routePrefix}/{ltId}', '{$packageName}@ExampleController@show')->name('{$routePrefix}.show');
// LtRoute::post('/{$routePrefix}', '{$packageName}@ExampleController@store')->name('{$routePrefix}.store');
// LtRoute::patch('/{$routePrefix}/{ltId}', '{$packageName}@ExampleController@update')->name('{$routePrefix}.update');
// LtRoute::delete('/{$routePrefix}/{ltId}', '{$packageName}@ExampleController@destroy')->name('{$routePrefix}.delete');
";
    }

    // Fallback return to avoid TypeError for non-MVC PHP resource types
    return "";
    }
    
    // fetching publishing page to for content
    public function publishedPage($model){
        $ltId = $model->ltId;
        $contentType= $model->contentType;
        $pageArr = [];
        $publishPageArr = [];
        
          // to fetch all the publish pages  
        $pageService = new TbPageService();
        $result = $pageService->fetchPublishPages();
        
           
        // to fetch publish page from page content for the mergin
        $pageContentService = new TbPageContentService();
        $publishedContent = $pageContentService->publishPage($ltId, $contentType);
      
        foreach ($publishedContent as $item) {
            $publishPageArr[$item->pageId] = 1;
        }

        foreach ($result as $item) {
            $ltId = $item->ltId;
            $item->isPublished = isset($publishPageArr[$ltId]) ? $publishPageArr[$ltId] : "0";
            $pageArr[] = $item;
        }
        
        usort($pageArr, function ($a, $b) {
            return $b->isPublished <=> $a->isPublished;
        });
        
        $publishPageArr = [];
        $result = [];
        $publishedContent = [];
        
        if($pageArr){
            return LtResponse::json('Page record fetch successfully for publishing', 3504, 200, $pageArr);
        }else{
            return LtResponse::json('No page record found for publishing', 3505, 100);
        }
        
        
        
    }
    
    public function fetchPublishContent($ltId = null){
        
        $this->contentModel->select('lt_id, content_name, package_name, description, is_published, content_type');
        if($ltId !== null){
         $publishContent = $this->contentModel->where('ltId', '=', $ltId)->get();
        }else{
          $publishContent = $this->contentModel->get();
        }

        return $publishContent;
        
    }
    
    
    public function deleteContent($ltId = null, $packageName = null){
        
        if($packageName !== null){
            $this->contentModel->delete('packageName', '=', $packageName);
            return $this->contentModel->responseJson();
        }else{
            
            $existing = $this->contentModel->select()->where('ltId', '=', $ltId)->get();
            $id = $ltId;

            if (empty($existing)) return LtResponse::json('Unable to delete content, no record found', 3506, 100);
            $pageContentService = new TbPageContentService();
            $contentData = $existing[0];
            $contentName = $contentData->contentName;
            $contentType = strtolower((string) $contentData->contentType);
            $packageName = $contentData->packageName;

            $packageResourceType = trim((string) ($contentData->packageResourceType ?? ''));
            $additionalPath = (string) ($contentData->additionalPath ?? '');

            if ($packageResourceType === 'Views') {
                $pageModel = new TbPage();
                $pageRows = $pageModel->select('lt_id')->where('pageName', '=', $contentName)->andWhere('packageName', '=', $packageName)->get();

                if (!empty($pageRows)) {
                    $id = $pageRows[0]->ltId;
                }

                // deleting from Menu service
                $menuService = new TbMenuService();
                $paramsData = [
                    'packageName' => $packageName,
                    'contentName' => $contentName
                ];

                $resultMenu = $menuService->deleteMenu(params:$paramsData);

                // delete page service
                $pageService = new TbPageService();
                $result = $pageService->deletePages(params:$paramsData);
            }
            if (in_array(strtolower($contentType), ['module', 'plugin', 'theme'], true)) {
                $publishedContent = $pageContentService->deletePageContent($id);
                $path = $this->buildPackageFilePath($contentType, $packageName, $packageResourceType, $additionalPath);
                LtFile::path($path)->deleteFile($contentName);

                $ddmpath = "packages/{$contentType}s/{$packageName}/ddm";
                $ddmContentName = pathinfo($contentName, PATHINFO_FILENAME);
                $ddmFilename = "{$ddmContentName}.{$packageResourceType}.lifetech";
                LtFile::path($ddmpath)->deleteFile($ddmFilename);
            } elseif ($contentType == 'html' || $contentType == 'text') {
                $publishedContent = $pageContentService->deletePageContent($id);
                $filePath = "includes/lifecontents";
                LtFile::path($filePath)->deleteFile($contentName);
            }
                $this->contentModel->processRequest();
                $this->contentModel->delete('ltId', '=', $ltId);
                
                return $this->contentModel->responseJson();
        }
        
        
       
    }
    
    
    public function togglePublishedContent($packageName = null, $isPublished = 0){
        $publish = false;
        $this->contentModel->updatedBy = LtSession::get('ltUid');
            $this->contentModel->isPublished = $isPublished;
        if($packageName !== null){
            $this->contentModel->update('packageName', '=', $packageName);
            $publish =true;
        }else{
            $ltId = $this->request->ltId; 
            $this->contentModel->update('ltId', '=', $ltId); 
            $publish =true;
        }
        if($publish){
            return $this->contentModel->responseJson(); 
        }
    }
  
    public function download($model){
        $ltId = $model->ltId;
        if(empty($ltId)) return;
        
        $rows = $model->select('content_name, package_name, content_type, package_resource_type, additional_path, store_type')->where('ltId', '=', $ltId)->get();
        if (empty($rows)) return;
        $content = $rows[0];
        $contentType = strtolower((string) $content->contentType);
        $contentName = $content->contentName;

        $path = $this->buildPackageFilePath(
            $contentType,
            $content->packageName,
            (string) ($content->packageResourceType ?? ''),
            (string) ($content->additionalPath ?? '')
        );
        
        $result = LtFile::path($path)->download($contentName);
        return LtResponse::json('File downloaded successfully.', 3504, 200);
    }
    
    public function upload($model){
        $ltId = $model->ltId;
        if(empty($ltId)) return;
        
        $rows = $model->select('content_name, package_name, content_type, package_resource_type, additional_path, store_type')->where('ltId', '=', $ltId)->get();
        if (empty($rows)) return;
        $content = $rows[0];
        $contentType = strtolower((string) $content->contentType);
        $contentName = $content->contentName;

        $path = $this->buildPackageFilePath(
            $contentType,
            $content->packageName,
            (string) ($content->packageResourceType ?? ''),
            (string) ($content->additionalPath ?? '')
        );
        $uploadFileContentPath = $file = $_FILES['file']['tmp_name'];
        $uploadFileContent = file_get_contents($uploadFileContentPath);
        $result = LtFile::path($path)->writeFile($contentName, $uploadFileContent);
        
        return $result;

    }
  
    public function dashboardAnalysis(){
        $contents = $this->contentModel->select()->get();
        
        $theme = $module = $text = [];
        foreach($contents as $content){
            if($content->contentType === 'theme'){
                $theme[] = $content;
            }
            if($content->contentType === 'module'){
                $module[] = $content;
            }
            if($content->contentType === 'text'){
                $text[] = $content;
            }
        }
        $result = ['Theme Content' => count($theme), 'Module Content' => count($module), 'User Content' => count($text), 'totalContents' => count($contents)];
        return $result;
    }
    

    private function parsePathDetails(string $path){
        // 1. Normalize directory separators
        $normalizedPath = trim(str_replace('\\', '/', $path), '/');
        
      
        
        $segments = array_values(array_filter(explode('/', trim($normalizedPath, '/'))));
        
        // 3. Extract the first folder after package name (e.g. "Views", "components", "services")
        $firstFolder = array_shift($segments) ?? '';
          
        $type = $firstFolder;
    
        // 4. Pop the filename at the end if present
        if (!empty($segments)) {
            array_pop($segments);
        }
    
        // 5. Remaining segments make up the additional path
        $additionalPath = !empty($segments) ? '/' . implode('/', $segments) : '/';
    
        return [
            'type'           => $type,
            'additionalPath' => $additionalPath,
        ];
    }
    
     public function synchronizeContent(){
        $packageName = $this->request->packageName;
        $packageType = strtolower((string)$this->request->packageType);
        $items       = $this->request->items;
    
        if (empty($packageName) || empty($packageType) || empty($items) || !is_array($items)) {
            return LtResponse::json('Invalid synchronization payload', 3504, 100);
        }
    
        $responses = [];
    
        foreach ($items as $item) {
            
            $relativePath = $item['relativePath'] ?? '';
            
            // Extract type and subfolder path
            $pathDetails = $this->parsePathDetails($relativePath);

            $isServices = ($pathDetails['type'] === 'Services');
            $isView = ($pathDetails['type'] === 'Views') ? 'theme' : null;
            $payload = [
                'contentName'         => $item['contentName'],
                'storeType'           => 'folder',
                'description'         => "Synchronized from file manager",
                'packageName'         => $packageName,
                'pageType'            => $isView,
                'packageResourceType' => $pathDetails['type'],
                'additionalPath'      => $pathDetails['additionalPath'],
                'contentType'         => $packageType,
                'isPublished'         => 1
            ];
            

            $storeResponse = $this->store($payload, $isServices);
    
            if (is_string($storeResponse)) {
                $storeResponse = json_decode($storeResponse, true);
            }
    
            $responses[] = $storeResponse;
            // $responses[] = $payload;
        }
    
        if (empty($responses)) {
            return LtResponse::json('Failed to synchronize', 3504, 100);
        }
        /*
         * Process pending layouts.
         */
        $layoutResult = $this->processPendingLayouts($packageName,$packageType);
        
        // return LtResponse::json('Synchronization completed', 200, 200, ['contents' => $responses,'layouts' => $layoutResult]);
        
        return LtResponse::json('Synchronized successfully', 3500, 200, $responses);
    }
    

    /**
     * Read pending layouts, assign them, and update JSON files.
     *
     * Successful items are appended to AppliedLayouts.json.
     * Failed items remain in PendingLayouts.json.
     */
    private function processPendingLayouts(string $packageName,string $packageType): array {
    
        $result = ['total' => 0,'successful' => 0,'failed' => 0];
    
        $layoutsDir ="packages/".$packageType.'s/'.$packageName.'/Storage/Layouts';
    
        $pendingFile = $layoutsDir . '/PendingLayouts.json';
        $appliedFile = $layoutsDir . '/AppliedLayouts.json';
    
        if (!is_file($pendingFile)) {
            return $result;
        }
    
/*
         * STEP 1: Read PendingLayouts.json.
         */
        $pendingContent = file_get_contents($pendingFile);

        if ($pendingContent === false) {
            throw new \RuntimeException(
                'Unable to read PendingLayouts.json'
            );
        }

        // Remove UTF-8 BOM if present and trim whitespace
        $pendingContent = trim($pendingContent, "\xEF\xBB\xBF \t\n\r\0\x0B");

        if ($pendingContent === '') {
            return $result;
        }

        try {
            $pendingLayouts = json_decode($pendingContent, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw new \RuntimeException(
                'Invalid JSON in PendingLayouts.json: ' . $e->getMessage()
            );
        }
    
        $result['total'] = count($pendingLayouts);
    
        if (empty($pendingLayouts)) {
            return $result;
        }
        
       
/*
         * STEP 2: Load existing applied layouts.
         */
        $appliedLayouts = [];

        if (is_file($appliedFile)) {

            $appliedContent = file_get_contents($appliedFile);

            if ($appliedContent === false) {
                throw new \RuntimeException('Unable to read AppliedLayouts.json');
            }

            $appliedContent = trim($appliedContent, "\xEF\xBB\xBF \t\n\r\0\x0B");

            if ($appliedContent !== '') {
                $appliedLayouts = json_decode($appliedContent, true, 512, JSON_THROW_ON_ERROR);

                if (!is_array($appliedLayouts)) {
                    throw new \RuntimeException('AppliedLayouts.json must contain an array');
                }
            }
        }
        
        
    
        /*
         * STEP 3: Attempt each pending layout assignment.
         */
        $remainingLayouts = [];
    
        foreach ($pendingLayouts as $layoutItem) {
    
            if (!is_array($layoutItem)) {
                $remainingLayouts[] = $layoutItem;
                $result['failed']++;
                continue;
            }
            
            try {
    
                // Calling assignLayouts() method.
                $assignRes = $this->assignLayouts($layoutItem);
                
                // $remainingLayouts[] = $assignRes;
                if (is_string($assignRes)) {
                    $assignRes = json_decode($assignRes,true);
                }
    
                $isSuccess = $assignRes['responseCategory'] == '200';
    
                if ($isSuccess) {
    
                    // Avoid appending an identical record twice.
                    $alreadyApplied = false;
    
                    foreach ($appliedLayouts as $existing) {
                        if ($existing === $layoutItem) {
                            $alreadyApplied = true;
                            break;
                        }
                    }
    
                    if (!$alreadyApplied) {
                        $appliedLayouts[] = $layoutItem;
                    }
    
                    $result['successful']++;
    
                } else {
    
                    $remainingLayouts[] = $layoutItem;
                    $result['failed']++;
                }
    
            } catch (\Throwable $e) {
    
                $remainingLayouts[] = $layoutItem;
                $result['failed']++;
    
                LtResponse::json('Layout assignment failed: '. $e->getMessage());
            }
        }
        
        /*
         * STEP 4: Persist successful assignments.
         *
         * Write AppliedLayouts.json before removing entries from
         * PendingLayouts.json to reduce loss after partial failures.
         */
        if ($result['successful'] > 0) {
    
            $appliedJson = json_encode(array_values($appliedLayouts), JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
    
            if (file_put_contents($appliedFile, $appliedJson, LOCK_EX) === false) {
                throw new \RuntimeException(
                    'Failed to update AppliedLayouts.json'
                );
            }
    
            $pendingJson = json_encode(array_values($remainingLayouts), JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
    
            if (file_put_contents($pendingFile, $pendingJson, LOCK_EX) === false) {
                throw new \RuntimeException(
                    'Failed to update PendingLayouts.json'
                );
            }
        }
    
        return $result;
    }
    private function getEnabledResourceFolders(string $packageType): array
    {
        $packageType = strtolower(trim($packageType));
        $defaults = [
            'theme'  => ['Components', 'Layouts', 'Views', 'Assets'],
            'module' => ['Models', 'Controllers', 'Services', 'Views', 'Routes'],
            'plugin' => ['Models', 'Controllers', 'Services', 'Views', 'Routes'],
        ];

        if (!isset($defaults[$packageType])) {
            return [];
        }

        try {
            $sqlConnect = DbConnect::dbDriver();
            // $packageType is strictly whitelisted above against ['theme', 'module', 'plugin']
            $stmt = $sqlConnect->prepare(
                "SELECT resource_type FROM tb_package_resource_type WHERE is_enabled = 1 AND `{$packageType}` = 1 ORDER BY resource_type ASC"
            );
            $stmt->execute();
            $rows = $stmt->fetchAll(\PDO::FETCH_COLUMN);

            if (!empty($rows)) {
                return array_values(array_filter(array_map('trim', $rows)));
            }
        } catch (\Throwable $e) {
            // Fall back to default folders below
        }

        return $defaults[$packageType];
    }

    
  public function scanContent(){
         
        $packageName = $this->request->packageName;
        $packageType = strtolower((string)$this->request->packageType);
    
        if (empty($packageName) || empty($packageType)) {
            return LtResponse::json('Package Name and Package Type cannot be empty', 3504, 100);
        }
        
        $folders = $this->getEnabledResourceFolders($packageType);
        if (empty($folders)) {
            return LtResponse::json('Unsupported package type', 3504, 100);
        }
    
        $baseFolder = ($packageType === 'theme') ? 'themes' : $packageType . 's';
        $packageBasePath = "packages/{$baseFolder}/{$packageName}";
    
        if (!is_dir($packageBasePath)) {
            return LtResponse::json("Directory not found: {$packageBasePath}", 3504, 100);
        }
    
        // 1. Fetch existing content records for this package
        
        $registered = $this->contentModel->select('content_name')->where('packageName', '=', $packageName)->andWhere('contentType', '=', $packageType)->get();
    
        $flipped = array_column($registered, 'contentName');
        $registeredLookup = array_flip($flipped);
        $discovered = [];
        
        // 2. Scan folders recursively
        // [REFACTOR] Was: foreach ($folderMap[$packageType] as $folder)
        foreach ($folders as $folder) {
            $folderPath = "{$packageBasePath}/{$folder}";
            $discovered[$folder] = [];
            // $discovered[$folder] = $folderPath;
    
            if (!is_dir($folderPath)) {
                continue;
            }
            
            
            
            $iterator = new \RecursiveIteratorIterator(
                new \RecursiveDirectoryIterator($folderPath, \FilesystemIterator::SKIP_DOTS),
                \RecursiveIteratorIterator::LEAVES_ONLY
            );
    
            foreach ($iterator as $file) {
                if ($file->isDir()) continue;
    
                $fileName = $file->getFilename();
    
                // Ignore auto-generated index.php & dotfiles
                if (strtolower($fileName) === 'index.php' || str_starts_with($fileName, '.')) {
                    continue;
                }
    
                $normalizedFilePath = str_replace('\\', '/', $file->getPathname()); // e.g., "packages/themes/ThemeBrainDump/Views/UserProfile.html"
                
                if (str_contains($normalizedFilePath, $packageName)) {
                    // 1. Find exactly where package name starts
                    $packagePos = strpos($normalizedFilePath, $packageName);
                    
                    // 2. Extract everything after package name
                    $subPath = substr($normalizedFilePath, $packagePos + strlen($packageName));
                    
                    // 3. Strip any leading forward slashes to get a clean relative path
                    $subPath = ltrim($subPath, '/');
                } else {
                    $subPath = $normalizedFilePath;
                }
                
                // Exclude already registered files
                if (isset($registeredLookup[$fileName])) {
                    continue;
                }
    
                $discovered[$folder][] = [
                    'contentName'  => $fileName,
                    'relativePath' => $subPath,
                    'category'     => $folder
                ];
            }
        }
    
        return LtResponse::json('Scan successful', 3500, 200, $discovered);
    }
    
     public function getFolders(){
        $resoucesType = $this->request->type; // e.g., 'View', 'Component'
        $additionalPath = $this->request->path; // e.g., '/', '/auth'
        $packageName = $this->request->packageName;
        $packageType = strtolower(trim($this->request->packageType ?? '')); //eg 'Module', 'Plugin', 'Theme'.
       
        if(empty($resoucesType)){
            return LtResponse::json('Resources Type can\'t be empty', 3504, 100);
        }
        if(empty($packageType)){
            return LtResponse::json('Package Type can\'t be empty', 3534, 100);
        }
        if(empty($packageName)){
            return LtResponse::json('Package Name can\'t be empty', 3534, 100);
        }

        // 1. Properly format the additional path with a leading slash if it's not empty
        $pathSuffix = '';
        if(!empty($additionalPath) && $additionalPath !== '/'){
            $pathSuffix = '/' . trim($additionalPath, '/');
        }

        // 2. Format the resource type
        $packageType = $packageType . 's';

        // 3. Safely build the full path
        $folderPath = rtrim("packages/" . $packageType . "/" . $packageName . "/" . $resoucesType . $pathSuffix, '/');
        
        $responses = [];

        // 4. Verify directory exists before attempting to scan it
        if(is_dir($folderPath)){
            // array_diff removes '.' and '..' cleanly without relying on array_slice
            $files = array_diff(scandir($folderPath), ['.', '..']);
            
            foreach ($files as $file){
                $filePath = $folderPath . DIRECTORY_SEPARATOR . $file;
                
                // 5. Only push to response if it is ACTUALLY a directory
                if(is_dir($filePath)){
                    // We only need to return the folder name to match the frontend dropdown logic
                    $responses[] = $file; 
                }
            }
        }
        
        if(empty($responses)) return LtResponse::json('No subdirectory found', 3501, 100);
        
        return LtResponse::json('validate successfully', 3512, 200, $responses);
    }
    
    
    public function fetchLayouts(){
        $packageName = $this->request->packageName;
    
        if (empty($packageName)) {
            return LtResponse::json('Package Name cannot be empty', 3504, 100);
        }
    
        // [REFACTOR] Upgraded from legacy themeResourceType = 'Layout' to packageResourceType = 'Layouts'
        $layouts = $this->contentModel
            ->select('content_name, description, package_name')
            // ->where('themeResourceType', '=', 'Layout')
            ->where('packageResourceType', '=', 'Layout')
            ->get();
    
        if (empty($layouts)) {
            return LtResponse::json('No Layouts found', 3506, 100);
        }
    
        // Group layouts by package_name
        $grouped = [];
        foreach ($layouts as $layout) {
            $pkg = $layout->packageName ?? 'Other';
            $grouped[$pkg][] = [
                'contentName' => $layout->contentName,
                'description' => $layout->description ?? '',
                'packageName' => $pkg
            ];
        }
    
        // Sort to ensure the requested package appears at the top
        uksort($grouped, function($a, $b) use ($packageName) {
            if ($a === $packageName) return -1;
            if ($b === $packageName) return 1;
            return strcasecmp($a, $b);
        });
    
        return LtResponse::json('Layouts fetched successfully', 3507, 200, [
            'currentPackage' => $packageName,
            'groupedLayouts' => $grouped
        ]);
    }
    
    public function assignLayouts($data){
        
        if (!is_array($data)) {
            return LtResponse::error('Invalid layout assignment data', 3504, 100);
        }
        $sqlConnect = DbConnect::dbDriver();
        
        $layoutName = $data['layoutName'] ?? null;
        $contentDetails = $data['contentName'] ?? $data['contentId'];
        $layoutPackageName = $data['layoutPackageName'] ?? null;
        
        if (empty($layoutName) ||empty($contentDetails) || empty($layoutPackageName)) {
            return LtResponse::error('Please provide layout, content and package name', 3504, 100);
        }
    
        /*
         * STEP 1: Find the content by ID or content name.
         */

        $searchById = ctype_digit((string)$contentDetails);
        $sql = "
            SELECT
                content_name AS contentName,
                lt_id AS ltId,
                package_name AS packageName
            FROM tb_content
              WHERE " . ($searchById
                  ? "lt_id = :contentDetails"
                  : "content_name = :contentDetails") . "
            LIMIT 1
        ";
        
        $stmt = $sqlConnect->prepare($sql);
        
        $stmt->execute([
            ':contentDetails' => $contentDetails
        ]);
        
        $content = $stmt->fetch(\PDO::FETCH_OBJ);
        
        if(empty($content)) return LtResponse::json('No Contents found', 3508, 100);
  
        $pageModel = new TbPage();
        $pageRecords = $pageModel->select('lt_id')->where('pageName', '=', $content->contentName)->andWhere('packageName', '=', $content->packageName)->get();
        $pageData = $pageRecords[0] ?? null;
        if(empty($pageData)) return LtResponse::json('No Page found', 3509, 100);
        
        /*
         * STEP 3: Assign the layout to the page.
         */
        $pageModel->themeLayout = $layoutName;
        $pageModel->themeLayoutPackage = $layoutPackageName;
        $pageModel->updatedBy = $this->userId;
        $pageModel->updatedAt = $this->ltNow;
        $pageModel->update('ltId', '=', $pageData->ltId);
        
        return $pageModel->responseJson(); 

    }
    
    
    public function contentRegions(){
        $contentName = $this->request->contentName;
        $contentId = $this->request->contentId;
        $packageName = $this->request->packageName;
        $pageModel = new TbPage();
        $sqlConnect = DbConnect::dbDriver();
       
        if (empty($contentName) || empty($packageName)) {
            return LtResponse::json('please provide content name and package name', 3504, 100);
        }
        
        $pageData = $pageModel->select('lt_id, page_name')->where('pageName', '=', $contentName)->andWhere('packageName', '=', $packageName)->get();
        
        if (empty($pageData)) return LtResponse::json("No Page found for content {$contentName}", 3511, 100);
        
        $pageContentService = new TbPageContentService();
        $publishedContents = $pageContentService->fetchPublished($pageData[0]->ltId);
        
        if(empty($publishedContents)) return LtResponse::json('No Publish Content Found', 3012, 100);
        
        $contentIds = array_column($publishedContents, 'contentId');
        
        $placeholders = implode(', ', array_fill(0, count($contentIds), '?'));
        
        $stmt = $sqlConnect->prepare("SELECT lt_id, content_name, package_name FROM tb_content WHERE lt_id IN ($placeholders)");

        // 3. Execute and pass the raw array directly
        $stmt->execute($contentIds);
        $results = $stmt->fetchAll(\PDO::FETCH_ASSOC);
        //map the result ltId to contentName
        $nameMap = [];
        $pkgMap = [];
        if(!empty($results)){
            foreach($results as $row){
                $nameMap[$row['lt_id']] = $row['content_name'];
                $pkgMap[$row['lt_id']] = $row['package_name'];
            }
        }
        
        //update the original record with name
        foreach($publishedContents as &$content){
            $name = $nameMap[$content->contentId] ?? '';
            $pkg = $pkgMap[$content->contentId] ?? '';
            $content->contentName = $name;
            $content->packageName = $pkg;
        }
        
        unset($content);

        if(empty($publishedContents)) return LtResponse::json('No Region found', 3501, 100);
        
        return LtResponse::json('Regions Found', 3500, 200, $publishedContents);
    }
        
        
}