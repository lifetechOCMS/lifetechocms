<?php
namespace Lt\Modules\MdLt\Controllers;

use Lt\Modules\MdLt\Models\TbContent;

use Lt\Modules\MdLt\Services\LtService;
use Lt\Modules\MdLt\Services\LtRequest;

use Lt\Modules\MdLt\Services\TbContentService;


/**
 *  RESPONSE CODE 3500 - 3599
 */ 

class TbContentController
{
    
    public function show(){
        $dataModelService = new TbContentService();
        return $dataModelService->show();
    }
    
    public function store(){
        
        $contentModel = new TbContent();  
        $contentModel->processRequest();
        
        $contentModel->validateRequest([
            'contentName' => 'required',
            'description' => 'required',
        ]);
  
        $dataModelService = new TbContentService();
        $response = $dataModelService->store($contentModel, false);
        
        return $response;
        
    }

    public function autoCreate(){
        $dataModelService = new TbContentService();
        $response = $dataModelService->autoCreate();
        
        return $response;
    }
    
    public function update(){
        $dataModelService = new TbContentService();
        $response = $dataModelService->update();
        
        return $response;
    }

    
    public function destroy(){
        
        $contentModel = new TbContent();
        $contentModel->processRequest(); 
        $ltId =  $contentModel->ltId;
              
        $dataModelService = new TbContentService();
        $response = $dataModelService->deleteContent($ltId);
        
        return $response;

    }
    
    public function publishedPages(){
        $contentModel = new TbContent();
        $contentModel->processRequest(); 
    
        $dataModelService = new TbContentService();
        $response = $dataModelService->publishedPage($contentModel);
        
        return $response;
        
    }
    
    public function synchronizeContent(){

        $dataModelService = new TbContentService();
        $response = $dataModelService->synchronizeContent();
        
        return $response;
    }
    
    public function scanContent(){
        $dataModelService = new TbContentService();
        $response = $dataModelService->scanContent();
        
        return $response;
    }

    public function toggleRole(){
        $dataModelService = new TbContentService();
        return $dataModelService->toggleRole();
    }

    public function moveContents(){
        $dataModelService = new TbContentService();
        return $dataModelService->moveContents();

    }
    
    public function downloadContent(){
        
        $contentModel = new TbContent();
        $contentModel->processRequest(); 
    
        $dataModelService = new TbContentService();
        $response = $dataModelService->download($contentModel);

        return $response;
        
    }
    
    public function uploadContent(){
        
        $contentModel = new TbContent();
        $contentModel->processRequest(); 
    
        $dataModelService = new TbContentService();
        $response = $dataModelService->upload($contentModel);
        
        return $response;
        
    }
    
    public function getFolders(){
        
        $dataModelService = new TbContentService();
        $response = $dataModelService->getFolders();
        
        return $response;
        
    }
    
    public function fetchLayouts(){
        
        $dataModelService = new TbContentService();
        $response = $dataModelService->fetchLayouts();
        
        return $response;
        
    }
    
    public function assignLayouts(){
        $request = new LtRequest;
        $data = [
            'layoutName' => $request->layoutName,
            'contentId' =>  $request->contentId,
            'layoutPackageName' => $request->layoutPackageName
        ];
        $dataModelService = new TbContentService();
        $response = $dataModelService->assignLayouts($data);
        
        return $response;
        
    }
    
    public function contentRegions(){
        
        
        $dataModelService = new TbContentService();
        $response = $dataModelService->contentRegions();
        return $response;
        
    }
    
    public function togglePublishedContent(){
        $contentModel = new TbContent();
        $contentModel->processRequest(['isPublished']); 
        
        $isPublished = LtService::getIsValue($contentModel->isPublished);
        
        $dataModelService = new TbContentService();
        $response = $dataModelService->togglePublishedContent(null, $isPublished);
        return $response;
 
    }
    
    
    
}