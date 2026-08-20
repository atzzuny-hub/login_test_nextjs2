
import { apiFetch } from "./client";

export interface LoginResponse{
    email: string,
    name: string,
    auth: string,
    accessToken: string,
    refreshToken: string,
    tmzn: string,
    utc: string,
    webClientIds: string[] | null,
}


export function login(email:string, password:string){
    return apiFetch<LoginResponse>("/auth/login", {
        method:"POST",
        body: JSON.stringify({email, password}),
    })
}

export function logout(refreshToken:string){
    return apiFetch("/auth/logout",{
        method:"POST",
        body: JSON.stringify({refreshToken}),
    })
}