<?php
namespace Lt\Modules\MdLt\Services;

use Lt\Modules\MdLt\Models\TbRole;
use Lt\Modules\MdLt\Services\LtResponse;
use Lt\Modules\MdLt\Services\LtRequest;
use Lt\Modules\MdLt\Services\LtSession;
use Lt\Modules\MdLt\Services\LtService;

use Lt\Modules\MdLt\Models\TbFormRole;
use DbConnect;

/**
 *  RESPONSE CODE 3200 - 3299
 */ 


class TbRoleService
{
        protected $roleModel;
        protected $request;
        protected $ltNow;
        protected $userId;
        
        public function __construct(){
            $this->roleModel = new TbRole();
            $this->request = new LtRequest;
            $this->ltNow = date('Y-m-d H:i:s');
            $this->userId = LtSession::get('ltUid');
        }
        
        
        public function store() {
            $this->roleModel->validateRequest(['roleName' => 'required|min:3']);
        
            $roleName = trim($this->request->roleName ?? '');
            $remoteId = trim(strtolower($this->request->remoteId ?? ''));
        
            // 1. Determine final ltId (remote override vs auto-generated)
            if (!empty($remoteId)) {
                if (!preg_match('/^[a-z0-9]{12}$/', $remoteId)) {
                    return LtResponse::json('Remote ID must be 12 characters and contain only lowercase letters (a-z) and numbers (0-9).', 3001, 100);
                }
        
                // Check ID uniqueness
                $roleCheck = new TbRole();
                $idExists = $roleCheck->select()->where('ltId', '=', $remoteId)->get();
                if (!empty($idExists)) {
                    return LtResponse::json('A role with this ID already exists.', 3002, 100);
                }
        
                $finalLtId = $remoteId;
            } else {
                $finalLtId = LtService::generateLtId();
            }
        
            // 2. Check roleName uniqueness using a fresh query/model instance
            $nameCheck = new TbRole();
            $nameExists = $nameCheck->select()->where('roleName', '=', $roleName)->get();
            if (!empty($nameExists)) {
                return LtResponse::json("A Role Record with this name [ $roleName ] already exists", 3202, 100);
            }
        
            // 3. Assign properties to model
            $this->roleModel->ltId        = $finalLtId;
            $this->roleModel->roleName    = $roleName;
            $this->roleModel->updatedAt    = $this->ltNow;
            $this->roleModel->createdAt    = $this->ltNow;
            $this->roleModel->isProtected = $this->request->isProtected ?? 0;
            $this->roleModel->updatedBy   = LtSession::get('ltUid');
        
            // 4. Save record
            $this->roleModel->insert();
        
            // 5. Alter table columns using the true saved ID ($finalLtId)
            if ($this->roleModel->responseCategory == '200') {
                $tables = ['tb_content', 'tb_page', 'tb_menu', 'bked_content_editor'];
                LtService::alterTableColumn($tables, $finalLtId);
            }
        
            return $this->roleModel->responseJson();
        }
        
         /**
         *   GET FORM ROLES
         */
        
        public function getFormRoles(){

            $formRoleModel = new TbFormRole();
            $query = $formRoleModel->select('lt_id, form_name, form_role')->get();
            if(empty($query)) return LtResponse::json("No Form Roles found", 3205, 100); 
            return LtResponse::json("Form Roles found", 3205, 200, $query);
        } 
         
         /**
         *   GET FORM ROLES
         */
         
         /**
         *   UPDATE FORM ROLES
         */
        
        public function updateFormRoles(){
            $newRoleId = $this->request->newRoleId ?? null;
            $formRoleltId = $this->request->formRoleltId ?? null;
            $formRoleModel = new TbFormRole();
            
            $formRoleModel->formRole = $newRoleId;
            $formRoleModel->update('ltId', '=', $formRoleltId);
            return $formRoleModel->responseJson();
        } 
         
         /**
         *   UPDATE FORM ROLES
         */
         
         /**
         *   UPDATE ROLES
         */
        
            public function update(){
                $roleModel = new TbRole(); 
                
                $roleModel->processRequest(); 
                $roleModel->validateRequest(['roleName' => 'required|min:3']);
                $roleModel->updatedBy = LtSession::get('ltUid');
                $roleModel->update('ltId', '=', $roleModel->ltId);
                return $roleModel->responseJson(); 
            } 
         
         /**
         *   UPDATE ROLES
         */
         
         /**
         *   DESTROY ROLES
         */
        
            public function destroy(){
                $roleModel = new TbRole(); 
                
                $roleModel->processRequest(); 
                $ltId = trim((string) ($roleModel->ltId ?? ''));

                if ($ltId === '') {
                    return LtResponse::json("Role ID is required", "3203", "100");
                }

                $checkRole = new TbRole();
                $protected = $checkRole->select('lt_id')->where('ltId', '=', $ltId)->andWhere('isProtected', '=', '1')->get();
                if (!empty($protected)) {
                    return LtResponse::json("This Role cannot be deleted because it is Protected", "3203", "100");
                }

                $roleModel->delete('ltId', '=', $ltId);
                if ((string) $roleModel->responseCategory === '200') {
                    $tables = ['tb_content', 'tb_page', 'tb_menu', 'bked_content_editor'];
                    LtService::dropTableColumn($tables, $ltId);
                }

                return $roleModel->responseJson();
            } 
         
         /**
         *   DESTROY ROLES
         */

         /**
         *   ROLE PERMISSION
         */
         
        public function rolePermission(){

             $publishType = strtolower(trim((string) ($this->request->publishType ?? '')));
             $publishAction = strtolower(trim((string) ($this->request->publishAction ?? '')));
             $roleId = trim((string) ($this->request->roleId ?? ''));
             $selected = $this->request->selected ?? [];

             //Validate $roleId before interpolating into SQL column names
             if ($roleId === '' || !preg_match('/^[A-Za-z0-9_]+$/', $roleId) || !$this->roleExist($roleId)) {
                 return LtResponse::json("Invalid role specified.", 3205, 100);
             }

             if (!in_array($publishType, ['all', 'router', 'package', 'content'], true)) {
                 return LtResponse::json("Invalid publish type specified. Use 'all', 'router', 'package', or 'content'.", 3205, 100);
             }

             if ($publishAction === 'revoke') {
                 $roleValue = 0;
             } elseif ($publishAction === 'grant') {
                 $roleValue = 1;
             } else {
                 return LtResponse::json("Invalid publish action specified. Use 'grant' or 'revoke'.", 3205, 100);
             }

             $sqlConnect = DbConnect::dbDriver();
            
             try {
                 $sqlConnect->beginTransaction();
                

                 if ($publishType === 'all') {
  
                     $sql = "UPDATE tb_content SET `{$roleId}` = :roleValue WHERE content_type IN ('module', 'plugin', 'theme') AND package_resource_type = :resourceType";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute([
                         ':roleValue'    => $roleValue,
                         ':resourceType' => 'Views',
                     ]);
                        
                     // update all pages
                     $sql = "UPDATE tb_page SET `{$roleId}` = :roleValue";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute([
                         ':roleValue' => $roleValue,
                     ]);
                    
                     // update all menu
                     $sql = "UPDATE tb_menu SET `{$roleId}` = :roleValue";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute([
                         ':roleValue' => $roleValue,
                     ]);

                 } elseif ($publishType === 'router') {

                     if (empty($selected) || !is_array($selected)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No routes selected.", 3205, 100);
                     }

                     $placeholders = [];

                     $params = [':roleValue' => $roleValue];
                     foreach (array_values($selected) as $i => $route) {
                         $routeArr = (array) $route;
                         $id = trim((string) ($routeArr['id'] ?? ''));
                         if ($id !== '') {
                             $key = ":router_{$i}";
                             $placeholders[] = $key;
                             $params[$key] = $id;
                         }
                     }

                     if (empty($placeholders)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No valid route IDs found.", 3205, 100);
                     }

                     $inClause = implode(',', $placeholders);
                     $sql = "UPDATE tb_page SET `{$roleId}` = :roleValue WHERE lt_id IN ({$inClause})";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute($params);

                 } elseif ($publishType === 'package') {

                     if (empty($selected) || !is_array($selected)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No packages selected.", 3205, 100);
                     }

                     $placeholders = [];

                     $params = [':roleValue' => $roleValue];
                     foreach (array_values($selected) as $i => $pkg) {
                         $pkgArr = (array) $pkg;
                         $pkgName = trim((string) ($pkgArr['packageName'] ?? ''));
                         if ($pkgName !== '') {
                             $key = ":pkg_{$i}";
                             $placeholders[] = $key;
                             $params[$key] = $pkgName;
                         }
                     }

                     if (empty($placeholders)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No valid package names found.", 3205, 100);
                     }

                     $inClause = implode(',', $placeholders);

                     // updating page table
                     $sql = "UPDATE tb_page SET `{$roleId}` = :roleValue WHERE package_name IN ({$inClause})";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute($params);

                     // updating menu table
                     $sql = "UPDATE tb_menu SET `{$roleId}` = :roleValue WHERE package_name IN ({$inClause})";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute($params);

                     // updating content table
                     $sql = "UPDATE tb_content SET `{$roleId}` = :roleValue WHERE package_resource_type = :resourceType AND package_name IN ({$inClause})";
                     $stmt = $sqlConnect->prepare($sql);
                     $stmt->execute(array_merge($params, [':resourceType' => 'Views']));

                 } elseif ($publishType === 'content') {
                     // Guard against empty $selected / empty placeholders
                     if (empty($selected) || !is_array($selected)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No content selected.", 3205, 100);
                     }

                     $contentPlaceholders = [];
                     $pkgPlaceholders = [];

                     $params = [':roleValue' => $roleValue];

                     foreach (array_values($selected) as $i => $content) {
                         $contentArr = (array) $content;
                         $cName = trim((string) ($contentArr['contentName'] ?? ''));
                         $pName = trim((string) ($contentArr['packageName'] ?? ''));
                         if ($cName !== '') {
                             $cKey = ":content_{$i}";
                             $contentPlaceholders[] = $cKey;
                             $params[$cKey] = $cName;
                         }
                         if ($pName !== '') {
                             $pKey = ":pkg_{$i}";
                             $pkgPlaceholders[] = $pKey;
                             $params[$pKey] = $pName;
                         }
                     }

                     if (empty($contentPlaceholders) || empty($pkgPlaceholders)) {
                         $sqlConnect->rollBack();
                         return LtResponse::json("No valid content records found.", 3205, 100);
                     }

                     $tables = ['tb_page' => 'page_name', 'tb_menu' => 'content_name', 'tb_content' => 'content_name'];
                     foreach ($tables as $table => $column) {
                         $sql = "UPDATE {$table} SET `{$roleId}` = :roleValue WHERE {$column} IN (" . implode(',', $contentPlaceholders) . ") AND package_name IN (" . implode(',', $pkgPlaceholders) . ")";
                         $stmt = $sqlConnect->prepare($sql);
                         $stmt->execute($params);
                     }
                 }
            
                 $sqlConnect->commit();
                 //Reflect actual action (granted/revoked) in success message
                 $actionLabel = $roleValue === 1 ? 'granted' : 'revoked';
                 return LtResponse::json("Role permission successfully {$actionLabel} for the selected", 3204, 200);
             } catch (\Throwable $e) {
                 if ($sqlConnect->inTransaction()) {
                     $sqlConnect->rollBack();
                 }
                 return LtResponse::error("failed: " . $e->getMessage(), 3205, 100, 'Role failed to published for the selected.');
             } 

         }
         
        /**
         *     ROLE PERMISSION
         */
         
        public function roleUserPermissionStatus($roles=[]){
 
            $rolesArr = is_array($roles) ? $roles : explode(',', (string) $roles);
            $rolesArr = array_values(array_filter(array_map('trim', $rolesArr)));
            $newRole = [];
            $sqlConnect = DbConnect::dbDriver();
            if (empty($rolesArr)) {
                return LtResponse::json('The role has been deactivated.', 3206, 100);
            }
            $placeholders = implode(',', array_fill(0, count($rolesArr), '?'));
            $sql = "SELECT lt_id FROM tb_role WHERE lt_id IN ($placeholders)  AND is_enabled = 1";
            $stmt = $sqlConnect->prepare($sql);
            $stmt->execute($rolesArr);
            $result = $stmt->fetchAll(\PDO::FETCH_OBJ);
            
            foreach($result as $item){
                $newRole[] = $item->lt_id;
            }
            
            if(empty($newRole)){
                return LtResponse::json('None of the specified roles are currently enabled.', 3206, 100);
            }else{
                return LtResponse::json('At least one role is enabled.', 3207, 200, $newRole);
            }
           
        }
        
        
        public function dashboardAnalysis(){
            $roles = $this->roleModel->select()->get();
            
            $roles = ['totalRoles' => count($roles)];
            return $roles;
        }
        
        /**
         *     ROLE EXIST
         */
         
        public function roleExist(String $role){
            $developerRoleId = $role;
            $roleExist = false;
            $checkRole = new TbRole();
            $exist = $checkRole->select('lt_id')->where('ltId', '=', $developerRoleId)->get();
            if(count($exist) > 0){
                $roleExist = true;
            }
            
            return $roleExist;
        }
         
         
        /**
         *     ROLE EXIST
         */
         
          /**
         *     get role name by id
         */
         
        public function getRoleNameById($role){
            try {
        
                $sqlConnect = DbConnect::dbDriver();
        
                if (is_array($role)) {
                    $rolesArr = $role;
                } else {
                    $rolesArr = explode(',', $role);
                }
        
                $rolesArr = array_filter(array_map('trim', $rolesArr));
        
                if (empty($rolesArr)) {
                    return null;
                }
        
                $placeholders = implode(',', array_fill(0, count($rolesArr), '?'));
        
                $sql = "SELECT GROUP_CONCAT(role_name SEPARATOR ', ') AS role_names
                        FROM tb_role
                        WHERE lt_id IN ($placeholders)
                        AND is_enabled = 1";
        
                $stmt = $sqlConnect->prepare($sql);
                $stmt->execute($rolesArr);
        
                return $stmt->fetchColumn();
        
            } catch (\PDOException $e) {
        
                $logError = 'ROLE ERROR [' . $e->getCode() . ']: ' . $e->getMessage();
                return LtResponse::error($logError);
            }
        }
        
            
        public function fetchRole(){
            $roleModel = new TbRole();
            $result = $roleModel->select('lt_id')->where('isEnabled', 1)->orderBy('created_at')->get();
            if(empty($result)) return "Failed to fetch role";
            return $result;
        }
         

}    