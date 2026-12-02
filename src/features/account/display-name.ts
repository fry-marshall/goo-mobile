import type { UserMeResponseDto } from '@/api/generated/model';

/** The first name of a person, the company name of a business. */
export function displayName(user: UserMeResponseDto): string {
  return (user.role === 'professional' ? user.company_name : user.first_name) ?? '';
}
