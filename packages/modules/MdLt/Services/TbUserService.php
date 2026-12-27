<?php
namespace Lt\Modules\MdLt\Services;

use Lt\Modules\MdLt\Models\TbUser;
use Lt\Modules\MdLt\Services\LtResponse;
use Lt\Modules\MdLt\Services\LtRequest;
use Lt\Modules\MdLt\Services\LtSession;
use Lt\Modules\MdLt\Services\LtAuth;
use Lt\Plugins\PlgMail\Services\PlgMailService;
use Lt\Plugins\PlgMail\Services\TbMailQueueService;
use LtDdm;

/**
 *  RESPONSE CODE 3000 - 3099
 */ 

class TbUserService
{
        protected $userModel;
        protected $request;
        protected $ltId;
        protected $userId;
        protected $ltNow;
        
        public function __construct(){
            $this->userModel = new TbUser();
            $this->request = new LtRequest;
            $this->ltNow = date('Y-m-d H:i:s');
            $this->ltId = ltId();
            $this->userId = LtSession::get('ltUid');
        }
        
        public function store($model){
            
            $username = $model->username;
            $email = $model->email;
            $roles = $model->roles;
            $exist = $model->select()->where('username', '=', $username)->orWhere('email', '=', $email)->get();
            
            if(count($exist) > 0){
                return  LtResponse::json('User record already exist', 3004, 100); 
            }
            
            $togetPasswordDetails = LtDdm::createPassword($model->password);
            $salt = $togetPasswordDetails->salt;
            $encrypt = $togetPasswordDetails->hash;
            
            $model->ltId = $this->ltId;
            $model->roleId = $roles;
            $model->updatedBy = $this->userId;
            $model->password = $encrypt;
            $model->salt = $salt;
            $model->formType = $model->formName;
            $model->createdAt = $this->ltNow;
            $model->updatedAt = $this->ltNow;
            
            $model->insert();
            
            //  send welcome email if the user insert succeeded
            if ($model->responseCategory != 100 && !empty($email)) {
                $firstName = trim($model->firstName ?? $username);
        
                try {
                    $mailQueue = new TbMailQueueService();
                    $mailQueue->sendFromTemplate(
                        'welcome_registration',
                        $email,
                        $firstName,
                        [
                            'site_name'     => 'LifeTech OCMS',
                            'first_name'    => $firstName,
                            'username'      => $username,
                            'login_url'     => ltSiteUrl() . '/login',
                            // 'support_email' => 'support@lifetech.host',
                            'support_email' => 'lifetechocms2016@gmail.com',
                            'year'          => date('Y'),
                        ],
                        null,
                        true // Sends immediately & logs into tb_mail_queue
                    );
                } catch (\Throwable $e) {
                    // Do not block registration if SMTP is unconfigured or offline
                }
            }
        
            return $model->responseJson();
        }
        
        public function dashboardAnalysis(){
            $users = $this->userModel->select()->get();
            
            $active = $notActive = [];
            foreach($users as $user){
                if($user->isEnabled == '1'){
                    $active[] = $users;
                }
                if($user->isEnabled == '0'){
                    $notActive[] = $users;
                }
            }
            $result = ['active' => count($active), 'notActive' => count($notActive), 'totalUsers' => count($users)];
            return $result;
        }
        

        public function requestPasswordReset()
        {
            $email = trim($this->request->email ?? '');
        
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                return LtResponse::json('Please provide a valid email address.', '3002', '100');
            }
        
            // 1. Safely fetch user (avoids undefined index [0] warning)
            $users = $this->userModel->select()->where('email', '=', $email)->get();
            $user  = $users[0] ?? null;
        
            // 2. Anti-Enumeration: Always return success even if user doesn't exist
            if (!$user) {
                return LtResponse::json(
                    "If an account is associated with: {$email}, You will receive a 6-digit code",
                    "3015",
                    "200"
                );
            }
        
            $username      = $user->username;
            $expiryMinutes = 10;
            $token         = $this->generateRandomToken(6);
        
            // 3. Persist hashed token in DB first so it is immediately valid when the email arrives
            $authTokenExpiry = date('Y-m-d H:i:s', time() + ($expiryMinutes * 60));
            $this->userModel->authToken       = hash('sha256', $token);
            $this->userModel->authTokenExpiry = $authTokenExpiry;
            $this->userModel->update('email', '=', $email);
        
            // 4. Render template 'otp_password_reset', dispatch via configured sender, and log to tb_mail_queue
            try {
                $mailQueue = new TbMailQueueService();
                $mailQueue->sendFromTemplate(
                    'otp_password_reset',
                    $email,
                    $username,
                    [
                        'site_name'      => 'LifeTech OCMS',
                        'username'       => $username,
                        'token'          => $token,
                        'expiry_minutes' => $expiryMinutes,
                        'year'           => date('Y'),
                    ],
                    null,
                    true // Sends immediately & records audit entry in tb_mail_queue
                );
            } catch (\Throwable $e) {
                // Keep anti-enumeration response intact even if SMTP fails; error is logged in tb_mail_queue
            }
        
            return LtResponse::json(
                "If an account is associated with: {$email}, You will receive a 6-digit code",
                "3015",
                "200"
            );
        }
        
        public function generateRandomToken($length = 6) {
    
            $token = '';
            for ($i = 0; $i < $length; $i++) {
                $token .= random_int(1, 9); // Generates a random digit between 0 and 9
            }
            return $token;
        }
        
        public function verifyOtp(){
            $email = $this->request->email;
            $otp = $this->request->otp;
            
            $hashOtp = hash('sha256', $otp);
            
           
            $exist = $this->userModel->select()->where('authToken', '=' , $hashOtp)->andWhere('email', '=' , $email)->get();
            
            
            if(count($exist) < 1) {
               return LtResponse::json("Incorrect Token", "30019", "100");
            }

            $userId = $exist[0]->ltId;
            $username = $exist[0]->username;
            $expirationTime = strtotime($exist[0]->authTokenExpiry);
            
            if(time() > $expirationTime){
                
                return LtResponse::json("Token Expired. Please Generate another Token","30017","100");
                
            }
                
                $verifiedToken = bin2hex(random_bytes(32));
                $newExpiry = date('Y-m-d H:i:s', time() + (10 * 60));
                 
                  // 5. Update Database (Using SHA-256 instead of MD5)
                $this->userModel->authToken = hash('sha256', $verifiedToken);
                $this->userModel->authTokenExpiry = $newExpiry;
                $this->userModel->update('email', '=', $email);
                 
                 return LtResponse::json('Token Verifed', "201", "200",  ['validationToken' => $verifiedToken, 'email'=> $email]);
        }
        

        public function reset()
        {
            $model = $this->userModel;
            $model->processRequest();
        
            $email    = trim($model->email ?? '');
            $token    = trim($model->token ?? '');
            $password = $model->password ?? '';
        
            if (empty($email) || empty($token) || empty($password)) {
                return LtResponse::json("Email, token, and new password are required.", "3001", "100");
            }
        
            $hashToken = hash('sha256', $token);
        
            $exist = $model->select()
                ->where('authToken', '=', $hashToken)
                ->andWhere('email', '=', $email)
                ->get();
        
            if (count($exist) < 1) {
                return LtResponse::json("Incorrect Token", "3019", "100");
            }
        
            $expirationTime = strtotime($exist[0]->authTokenExpiry);
            if (time() > $expirationTime) {
                return LtResponse::json("Token Expired. Please Generate another Token", "30017", "100");
            }
        
            $model->ltId            = $exist[0]->ltId;
            $username               = $exist[0]->username;
            $model->authToken       = null;
            $model->authTokenExpiry = null;
        
            $response = $this->resetPassword($model, $password);
            $decoded  = is_string($response) ? json_decode($response) : $response;
        
            // Only send security alert if the password reset succeeded
            if (($decoded->responseCategory ?? '200') == '200') {
                $dateNow = date('l, F j, Y g:i A');
        
                try {
                    $mailQueue = new TbMailQueueService();
                    $mailQueue->sendFromTemplate(
                        'password_updated_alert',
                        $email,
                        $username,
                        [
                            'site_name'     => 'LifeTech OCMS',
                            'username'      => $username,
                            'updated_at'    => $dateNow,
                            // 'support_email' => 'support@lifetech.host',
                            'support_email' => 'lifetechocms2016@gmail.com',
                            'year'          => date('Y'),
                        ],
                        null,
                        true // Sends immediately & records audit entry in tb_mail_queue
                    );
                } catch (\Throwable $e) {
                    // Password is already updated; any SMTP failure is captured in tb_mail_queue
                }
            }
        
            return $response;
        }
        
        public function resetPassword($model, $newPassword){
            
            $togetPasswordDetails = LtDdm::createPassword($newPassword);
            $salt = $togetPasswordDetails->salt;
            $encrypt = $togetPasswordDetails->hash;
    
            $model->updatedBy = LtSession::get('ltUid');
            $model->password = $encrypt;
            $model->salt = $salt;
            
            $model->update('ltId', '=', $model->ltId);
            return $model->responseJson(); 
            
        }
        
    }