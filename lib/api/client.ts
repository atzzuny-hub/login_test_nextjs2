

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

const localUser = localStorage.getItem("user")
const token = localUser ? (JSON.parse(localUser) as { accessToken: string }).accessToken : null

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}


export async function apiFetch<T>(path: string, options?:RequestInit):Promise<T> {

    const res = await fetch(`${BASE_URL}${path}`,{
        ...options,
        headers: { 
            "Content-Type": "application/json", 
            ...(token && {Authorization : `Bearer ${token}`}),
            ...options?.headers 
        },
    })

    if(!res.ok) throw new ApiError(res.status, `API 오류: ${res.status}`)
        
    return res.json()
    
}