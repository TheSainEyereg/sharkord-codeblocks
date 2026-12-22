import { Button, Label, Switch } from "@sharkord/ui";
import { useState } from "react";
import { setWrapOff, wrapOff } from "./wrap";

export const githubUrl = "https://github.com/TheSainEyereg/sharkord-codeblocks";

export function UserSettings() {
	const [off, setOff] = useState(() =>
		wrapOff());

	return (
		<>
			<Button asChild variant="outline" className="w-full">
				<a href={githubUrl} target="_blank" rel="noreferrer">
					GitHub
				</a>
			</Button>
			<Label>
				<Switch
					checked={off}
					onCheckedChange={(next) => {
						setOff(next);
						setWrapOff(next, document.documentElement);
					}}
				/>
				Don't wrap lines in code blocks
			</Label>
		</>
	);
}
