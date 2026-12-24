import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const load = () => import("./motion-features").then((module) => module.default);

/** Motion for one island. Its code arrives after the page works, and it moves nothing for who asks for less movement. */
export const Move = ({ children }: { children: ReactNode }) => (
	<LazyMotion features={load} strict>
		<MotionConfig reducedMotion="user" transition={{ type: "spring", visualDuration: 0.28, bounce: 0.1 }}>
			{children}
		</MotionConfig>
	</LazyMotion>
);
