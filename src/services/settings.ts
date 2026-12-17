import { apiClient } from "./api-client";
import { UploadProfilePictureResponse } from "@/types/settings";

export const FEEDBACK_CATEGORIES = [
  "suggestion",
  "compliment",
  "complaint",
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export type FeedbackSentiment = "positive" | "negative" | "neutral";

export interface SendFeedbackRequest {
  fullName: string;
  email: string;
  message: string;
  rating: number;
  category: FeedbackCategory;
}

export interface SendFeedbackResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    userId: string;
    email: string;
    message: string;
    rating: number;
    type: FeedbackSentiment;
    category: FeedbackCategory;
    status: "new";
    _id: string;
    createdAt: string;
    updatedAt: string;
  };
}

export const sendFeedback = async (
  feedback: SendFeedbackRequest,
): Promise<SendFeedbackResponse> => {
  const response = await apiClient.post<SendFeedbackResponse>(
    "/auth/user/send-feedback",
    feedback,
  );

  if (!response.data.success) {
    throw new Error(response.data.message || "Could not send your feedback.");
  }

  return response.data;
};

export interface UpdateProfileRequest {
  gender?: string;
  dateOfBirth?: string;
  LGA?: string;
  countryOfResidence?: string;
  houseAddress?: string;
  stateOfOrigin?: string;
  allergies?: string[];
  disLikes?: string[];
}

export interface UserProfile {
  _id?: string;
  id?: string;
  role?: "user" | "admin";
  isVerified?: boolean;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  gender: string | null;
  stateOfOrigin: string | null;
  LGA: string | null;
  houseAddress: string | null;
  countryOfResidence: string | null;
  dateOfBirth: string | null;
  allergies: string[];
  disLikes: string[];
}

export interface GetUserProfileResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: UserProfile;
}

export interface UpdateProfileResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data?: {
    allergies?: string[];
    disLikes?: string[];
  };
}

export const getUserProfile = async (): Promise<GetUserProfileResponse> => {
  const response = await apiClient.get<GetUserProfileResponse>(
    "/auth/user/get-profile",
  );

  if (!response.data.success) {
    throw new Error(response.data.message || "Could not load your profile.");
  }

  return response.data;
};

export const updateProfile = async (
  profile: UpdateProfileRequest,
): Promise<UpdateProfileResponse> => {
  const response = await apiClient.put<UpdateProfileResponse>(
    "/auth/user/update-profile",
    profile,
  );

  if (!response.data.success) {
    throw new Error(response.data.message || "Could not update your profile.");
  }

  return response.data;
};

export const uploadProfilePicture = async (
  file: File,
): Promise<UploadProfilePictureResponse> => {
  const formData = new FormData();
  formData.append("profilePicture", file);

  const response = await apiClient.post<UploadProfilePictureResponse>(
    "/auth/user/upload-profile-picture",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
};
