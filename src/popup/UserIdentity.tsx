import { useState, useEffect, useRef } from "react";
import { Input, Switch, Button, InputRef } from "antd";
import { UserProfileSchema } from "@loom/shared";
import {
  updateUserIdentity,
  updateUserIdentityEnabled,
} from "@/lib/user-profile";

interface UserIdentityProps {
  userProfile: UserProfileSchema | null;
}

export function UserIdentity({ userProfile }: UserIdentityProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [identityInput, setIdentityInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const inputRef = useRef<InputRef>(null);

  useEffect(() => {
    if (userProfile?.user_identity) {
      setIdentityInput(userProfile.user_identity);
    }
  }, [userProfile?.user_identity]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    setEnabled(userProfile?.user_identity_enabled ?? false);
  }, [userProfile?.user_identity_enabled]);

  const handleSaveIdentity = async () => {
    setIsLoading(true);
    try {
      const trimmedIdentity = identityInput.trim();
      const nextIdentity = trimmedIdentity || null;
      const prevIdentity = userProfile?.user_identity ?? null;
      const identityChanged = nextIdentity !== prevIdentity;

      if (!identityChanged) {
        setIsEditing(false);
        return;
      }

      const updatedProfile = await updateUserIdentity(nextIdentity);

      if (updatedProfile) {
        console.log(
          "[loom] user-identity: save identity success",
          nextIdentity,
        );
        // Edge function automatically handles prompt generation/regeneration
      } else {
        console.error("[loom] user-identity: failed to update identity");
      }

      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save identity:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleEnabled = async (checked: boolean) => {
    // 如果尝试开启但没有身份，进入编辑模式
    if (checked && !userProfile?.user_identity) {
      setIsEditing(true);
      return;
    }

    const previous = enabled;
    setEnabled(checked);
    setIsLoading(true);
    try {
      const updatedProfile = await updateUserIdentityEnabled(checked);
      if (!updatedProfile) {
        console.error("[loom] user-identity: failed to update enabled status");
        setEnabled(previous);
      }
      // Edge function automatically handles prompt generation/clearing
    } catch (error) {
      console.error("Failed to toggle identity feature:", error);
      setEnabled(previous);
    } finally {
      setIsLoading(false);
    }
  };

  const hasIdentity = !!userProfile?.user_identity;

  return (
    <>
      <div className="h-px bg-slate-900/5 my-3" />

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between h-5">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">身份模式</span>
            {hasIdentity && (
              <span className="text-[10px] text-slate-400 font-normal">
                {enabled ? "已启用" : "已停用"}
              </span>
            )}
          </div>
          <Switch
            size="small"
            checked={enabled}
            onChange={handleToggleEnabled}
            disabled={isLoading}
            style={
              enabled
                ? {
                    background:
                      "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)",
                  }
                : {}
            }
          />
        </div>

        <div
          className={`
            group relative flex items-center justify-between
            bg-slate-50 border border-slate-100 rounded-lg 
            transition-all duration-200
            ${
              isEditing
                ? "ring-2 ring-blue-100 border-blue-200 bg-white"
                : "hover:border-slate-200 hover:bg-slate-50/80 cursor-pointer"
            }
          `}
          onClick={() => !isEditing && !isLoading && setIsEditing(true)}
        >
          {isEditing ? (
            <div className="flex items-center w-full p-1 pl-2">
              <Input
                ref={inputRef}
                variant="borderless"
                size="small"
                className="p-0 text-xs text-slate-700 placeholder:text-slate-400 !bg-transparent focus:shadow-none"
                placeholder="输入职业/身份（如：程序员）"
                value={identityInput}
                onChange={(e) => setIdentityInput(e.target.value)}
                onPressEnter={handleSaveIdentity}
                disabled={isLoading}
                maxLength={10}
              />
              <div className="flex items-center gap-1 ml-2">
                <Button
                  type="text"
                  size="small"
                  className="!w-6 !h-6 !min-w-0 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSaveIdentity();
                  }}
                  loading={isLoading}
                >
                  ✓
                </Button>
                <Button
                  type="text"
                  size="small"
                  className="!w-6 !h-6 !min-w-0 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(false);
                    setIdentityInput(userProfile?.user_identity || "");
                  }}
                  disabled={isLoading}
                >
                  ✕
                </Button>
              </div>
            </div>
          ) : (
            <div className="w-full px-3 py-2 flex items-center justify-between">
              <span
                className={`text-xs ${
                  hasIdentity ? "text-slate-700" : "text-slate-400 italic"
                }`}
              >
                {hasIdentity
                  ? userProfile?.user_identity
                  : "点击设置身份以开启增强..."}
              </span>
              <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                编辑
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
