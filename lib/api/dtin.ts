import { apiFetch } from "./client";

export interface IProd{
    sku: string,
    productName: string,
    expQty: number,
    qty: number,
    excQty: number,
    unit: string,
}


export interface IInbound{
    idx: number,
    wmsId: number,
    wmsLinkId: number,
    wmsLinkName:string,
    statusOriginalCode: string,
    status: string,
    ganNo: string,
    clntName: string,
    cntyCd: string,
    reqDt: number,
    sipDt: number,
    etaDt: number,
    arvDt: number,
    prodList: IProd[],
    prodQty: number,
    contactName:string,
    contactTel: string,
    dataId: string,
    dataRegDt: number,
    dataUpdDt: number,
    regDt: number,
    updDt: number,
}

export interface ISearchParams{
    wmsLinkId : number,
    startDt : number,
    endDt : number,
    searchDt : string,
    pageNo : number,
    pageSize :number,
}



export function getDtinDataList(param:ISearchParams){
    return apiFetch<IInbound>('/dtin',{
        method: "GET",

    })
}