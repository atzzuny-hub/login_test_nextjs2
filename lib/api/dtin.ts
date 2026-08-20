// ─────────────────────────────────────────────────────────────
// lib/api/dtin.ts — 입고(dtin) 데이터 조회 API 목록
//
// 이 파일은 "어떤 주소로, 어떤 조건을 보내고, 어떤 모양의 데이터가
// 돌아오는지"만 정의한다. 토큰/재발급/에러 처리는 client.ts의 몫.
// ─────────────────────────────────────────────────────────────

import { apiFetch } from "./client";

// 입고 전표 안의 상품 한 줄
export interface IProd{
    sku: string,
    productName: string,
    expQty: number,
    qty: number,
    excQty: number,
    unit: string,
}


// 입고 전표 한 건의 모양 — 서버 응답의 필드명과 정확히 일치해야 한다.
// (서버가 주는 이름을 그대로 옮긴 것이라 reqDt, ganNo처럼 축약어가 많다)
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

// 조회 조건 — 어느 창고(wmsLinkId)의, 어떤 날짜 기준(searchDt)으로,
// 어느 기간(startDt~endDt, 밀리초 타임스탬프)을, 몇 개씩(pageSize) 볼지
export interface ISearchParams{
    wmsLinkId : number,
    startDt : number,
    endDt : number,
    searchDt : string,
    pageNo : number,
    pageSize :number,
}



// GET /dtin — 입고 목록 조회.
// GET 요청은 body가 없어서 조건을 주소 뒤 쿼리스트링(?a=1&b=2)으로 붙인다.
// 이걸 빼먹고 보내면 서버가 400(Bad Request)으로 거절한다.
export function getDtinDataList(param:ISearchParams){

    // URLSearchParams: 객체를 "a=1&b=2" 형태로 바꾸고 특수문자 인코딩까지 처리.
    // 문자열 쌍만 받기 때문에 number인 값들을 String(value)으로 변환한다.
    const qs = new URLSearchParams(
        Object.entries(param).map(([Key, value]) => [Key, String(value)])
    )
    return apiFetch<IInbound[]>(`/dtin?${qs}`,{
        method: "GET",})
}