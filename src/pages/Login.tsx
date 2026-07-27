import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Login() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0B]">
      <Card className="w-full max-w-sm border-[#26262B] bg-[#0A0A0B]">
        <CardHeader className="text-center">
          <CardTitle className="font-mono text-[#F4F2EC]">snapshot.</CardTitle>
        </CardHeader>
        <CardContent>
          <Button
            className="w-full bg-[#3DFF88] font-mono text-[#0A0A0B] hover:bg-[#3DFF88]/90"
            size="lg"
            asChild
          >
            <a href="/api/auth/x">Sign in with X</a>
          </Button>
          <p className="mt-4 text-center font-mono text-xs text-[#8a8a92]">
            we&apos;ll fetch your tweets and mint your first snapshot automatically
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
